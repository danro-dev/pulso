#include <bpf/libbpf.h>
#include <bpf/bpf.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdint.h>
#include <time.h>
#include <string.h>
// Loader owns all links for the lifetime of the agent. Nothing is pinned.
static struct bpf_object *obj;
static struct bpf_link *links[8];
static struct ring_buffer *rb;
static int map(const char *name){return bpf_object__find_map_fd_by_name(obj,name);}
int pulso_start(const void *buf,size_t n, ring_buffer_sample_fn cb, void *ctx){
 obj=bpf_object__open_mem(buf,n,NULL);
 if(!obj || bpf_object__load(obj))return -1;
 int fd=open("/sys/fs/cgroup",O_RDONLY|O_DIRECTORY|O_CLOEXEC);
 if(fd<0)return -2;
 struct bpf_program *prog;
 int i=0;
 bpf_object__for_each_program(prog,obj){
   if(i>=8 || !(links[i++]=bpf_program__attach_cgroup(prog,fd))) {close(fd);return -3;}
 }
 close(fd);
 rb=ring_buffer__new(map("events"),cb,ctx,NULL);
 return rb?0:-4;
}
int pulso_poll(void){return ring_buffer__poll(rb,250);}
uint64_t pulso_lost(void){uint64_t value=0;uint32_t i=0;bpf_map_lookup_elem(map("lost"),&i,&value);return value;}
int pulso_policy(uint32_t pid, uint32_t flags){
 if(!flags){bpf_map_delete_elem(map("policy"),&pid);return 0;}
 return bpf_map_update_elem(map("policy"),&pid,&flags,BPF_ANY);
}
int pulso_danger(uint32_t prefix,const uint8_t *addr,int remove){
 struct {uint32_t prefix;uint8_t ip[16];} key={prefix,{0}};
 memcpy(key.ip,addr,16);uint32_t val=1;
 return remove?bpf_map_delete_elem(map("danger"),&key):bpf_map_update_elem(map("danger"),&key,&val,BPF_ANY);
}
int pulso_allow(uint32_t pid,const uint8_t *addr,uint32_t seconds){
 struct {uint32_t pid;uint8_t ip[16];} key={pid,{0}};
 memcpy(key.ip,addr,16);
 struct timespec ts;clock_gettime(CLOCK_MONOTONIC,&ts);
 uint64_t until=((uint64_t)ts.tv_sec+seconds)*1000000000ULL+ts.tv_nsec;
 return bpf_map_update_elem(map("allow"),&key,&until,BPF_ANY);
}
