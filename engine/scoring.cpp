#include <algorithm>
#include <cmath>
#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define EXPORT
#endif
namespace {
constexpr bool neutral(int c) { return c>=0 && c<=7; }
constexpr bool warm(int c) { return c==7 || c==8 || c==10 || c==11 || c==13 || c==14; }
}
extern "C" {
EXPORT int color_score(int a,int b) {
 if(a==b) return 92;
 if(neutral(a)&&neutral(b)) return 95;
 if(neutral(a)||neutral(b)) return 88;
 if(warm(a)==warm(b)) return 74;
 return 62;
}
EXPORT int pair_score(int color_a,int color_b,int formal_a,int formal_b,int pattern_a,int pattern_b,int fit_a,int fit_b) {
 int value=color_score(color_a,color_b)-7*std::abs(formal_a-formal_b);
 if(pattern_a>0&&pattern_b>0) value-=18;
 if(fit_a==3&&fit_b==3) value-=10;
 return std::clamp(value,0,100);
}
EXPORT int outfit_score(int compatibility,int formality,int target,int warmth,int temperature,int style,int preference,int freshness,int proportion) {
 int occasion=std::max(0,100-22*std::abs(formality-target));
 int target_warmth=temperature<0?10:temperature<8?8:temperature<15?6:temperature<23?4:2;
 int climate=std::max(0,100-16*std::abs(warmth-target_warmth));
 double result=0.30*compatibility+0.20*occasion+0.20*climate+0.12*style+0.08*preference+0.05*freshness+0.05*proportion;
 return std::clamp(static_cast<int>(std::lround(result)),0,100);
}
// Version 2 weights: whole-outfit metrics computed from visual garment attributes.
EXPORT int fashion_score(int silhouette,int color,int occasion,int visual,int pattern,int taste,int weather,int texture,int finishing,int freshness) {
 const int weighted=20*silhouette+18*color+12*occasion+12*visual+10*pattern+10*taste+8*weather+5*texture+3*finishing+2*freshness;
 return std::clamp(static_cast<int>(std::lround(weighted/100.0)),0,100);
}
// A marginal coverage score used by the trip planner.
EXPORT int packing_priority(int new_days,int new_items,int score) {
 return new_days*1000/(std::max(1,new_items)) + score;
}
}
