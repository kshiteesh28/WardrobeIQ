#include <cassert>
#include <iostream>
extern "C" int color_score(int,int);
extern "C" int pair_score(int,int,int,int,int,int,int,int);
extern "C" int outfit_score(int,int,int,int,int,int,int,int,int);
extern "C" int packing_priority(int,int,int);
extern "C" int fashion_score(int,int,int,int,int,int,int,int,int,int);
int main(){
 assert(fashion_score(100,100,100,100,100,100,100,100,100,100)==100);
 assert(fashion_score(0,100,100,100,100,100,100,100,100,100)==80);
 assert(color_score(5,1)==95);
 assert(outfit_score(95,3,3,4,18,95,80,90,90)==95);
 assert(pair_score(5,1,3,3,0,0,1,1)>pair_score(5,1,0,4,1,2,3,3));
 assert(outfit_score(95,3,3,4,18,95,80,90,90)>outfit_score(95,0,3,10,18,95,80,90,90));
 assert(packing_priority(3,1,80)>packing_priority(3,3,90));
 for(int t=-40;t<50;++t) {auto n=outfit_score(90,2,3,4,t,80,60,90,90);assert(n>=0&&n<=100);}
 std::cout<<"Native scoring tests passed\n";
}
