// Linux cgroup v2. Bind app policy to the creator of each socket, not the softirq thread.
#include <linux/bpf.h>
#include <bpf/bpf_helpers.h>
#include <bpf/bpf_endian.h>
#define MAP(name,kind,k,v,n) struct { __uint(type,kind); __type(key,k); __type(value,v); __uint(max_entries,n); } name SEC(".maps")
MAP(owners,BPF_MAP_TYPE_LRU_HASH,__u64,__u32,262144);
MAP(policy,BPF_MAP_TYPE_HASH,__u32,__u32,65536);
MAP(lost,BPF_MAP_TYPE_ARRAY,__u32,__u64,1);
struct address { __u32 prefix; __u8 addr[16]; };
struct { __uint(type,BPF_MAP_TYPE_LPM_TRIE); __uint(map_flags,BPF_F_NO_PREALLOC); __uint(max_entries,65536); __type(key,struct address); __type(value,__u32); } danger SEC(".maps");
struct except { __u32 pid; __u8 addr[16]; };
MAP(allow,BPF_MAP_TYPE_HASH,struct except,__u64,4096);
struct { __uint(type,BPF_MAP_TYPE_RINGBUF); __uint(max_entries,1<<23); } events SEC(".maps");
struct event {
 __u32 pid,size,iface;
 __u16 local_port,peer_port;
 __u8 proto,send,denied,ipv6;
 __u8 local[16],peer[16];
 __u32 cap;
};
struct packet {struct event header; __u8 bytes[2048];};
static __always_inline int remember(void *ctx){
 __u64 cookie=bpf_get_socket_cookie(ctx);
 __u32 pid=bpf_get_current_pid_tgid()>>32;
 if(cookie && pid) bpf_map_update_elem(&owners,&cookie,&pid,BPF_ANY);
 return 1;
}
SEC("cgroup/sock_create") int create(struct bpf_sock *ctx){return remember(ctx);}
SEC("cgroup/connect4") int connect4(struct bpf_sock_addr *ctx){return remember(ctx);}
SEC("cgroup/connect6") int connect6(struct bpf_sock_addr *ctx){return remember(ctx);}
static __always_inline int account(struct __sk_buff *skb,int tx){
 __u64 key=bpf_get_socket_cookie(skb);
 __u32 *owner=bpf_map_lookup_elem(&owners,&key);
 struct event e={.size=skb->len,.send=tx,.iface=skb->ifindex};
 if(owner)e.pid=*owner;
 __u8 ips[32]={},first=0;
 __u16 ports[2]={};
 __u32 off=0;
 if(bpf_skb_load_bytes(skb,0,&first,1))return 1;
 if((first>>4)==4){
  if(bpf_skb_load_bytes(skb,12,&ips,8))return 1;
  if(ips[0]==127 && ips[4]==127)return 1;
  __builtin_memcpy(e.local,ips+(tx?0:4),4);
  __builtin_memcpy(e.peer,ips+(tx?4:0),4);
  bpf_skb_load_bytes(skb,9,&e.proto,1);
  off=(first & 15)*4;
 }else if((first>>4)==6){
  if(bpf_skb_load_bytes(skb,8,&ips,32))return 1;
  __builtin_memcpy(e.local,ips+(tx?0:16),16);
  __builtin_memcpy(e.peer,ips+(tx?16:0),16);
  bpf_skb_load_bytes(skb,6,&e.proto,1);
  off=40;e.ipv6=1;
 }else return 1;
 if(e.proto==6||e.proto==17){
  bpf_skb_load_bytes(skb,off,&ports,4);
  e.local_port=bpf_ntohs(ports[tx?0:1]);
  e.peer_port=bpf_ntohs(ports[tx?1:0]);
 }
 __u32 *p=bpf_map_lookup_elem(&policy,&e.pid);
 __u32 flags=p?*p:0;
 e.denied=flags&1;
 if(tx && !e.denied){
  struct address dst={.prefix=128};
  __builtin_memcpy(dst.addr,e.peer,16);
  if(!e.ipv6){
   __builtin_memset(dst.addr,0,16);dst.addr[10]=255;dst.addr[11]=255;
   __builtin_memcpy(dst.addr+12,e.peer,4);
  }
  if(bpf_map_lookup_elem(&danger,&dst)){
   struct except ex={.pid=e.pid};__builtin_memcpy(ex.addr,dst.addr,16);
   __u64 *until=bpf_map_lookup_elem(&allow,&ex);
   if(!until || *until<=bpf_ktime_get_ns())e.denied=2;
  }
 }
 int fail=0;
 if((flags&2) && !e.denied){
  struct packet *pkt=bpf_ringbuf_reserve(&events,sizeof(struct packet),0);
  if(pkt){
   __u32 n=e.size;if(n>2048)n=2048;
   pkt->header=e;
   if(n && !bpf_skb_load_bytes(skb,0,pkt->bytes,n))pkt->header.cap=n;
   bpf_ringbuf_submit(pkt,0);
  }else fail=1;
 }else fail=bpf_ringbuf_output(&events,&e,sizeof(e),0);
 if(fail){__u32 i=0;__u64 *v=bpf_map_lookup_elem(&lost,&i);if(v)__sync_fetch_and_add(v,1);}
 return e.denied?0:1;
}
SEC("cgroup_skb/egress") int out_net(struct __sk_buff *ctx){return account(ctx,1);}
SEC("cgroup_skb/ingress") int in_net(struct __sk_buff *ctx){return account(ctx,0);}
char LICENSE[] SEC("license")="GPL";
