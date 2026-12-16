// Curved glass, a mechanical iris, enamel, and brushed metal under soft studio lights.
export const vertex = `
attribute vec3 position,normal;
attribute vec2 surface;
uniform mat4 model;
uniform vec2 scale;
varying vec3 P,N,L;
varying vec2 M;
void main(){
  P=(model*vec4(position,1.)).xyz; N=mat3(model)*normal; L=position; M=surface;
  float w=1.-P.z*.092;
  gl_Position=vec4(P.xy*scale,-P.z*.11,w);
}
`

export const fragment = `
precision highp float;
varying vec3 P,N,L;
varying vec2 M;
uniform float closing,attention;
uniform sampler2D ceramic;
uniform vec3 upDir;
const float ribbonWidth = 111.0 / 1024.0;
float gauss(float v){return exp(-v*v);}
float softbox(vec3 r, vec3 c, vec2 halfsize, float blur){
  vec3 x=normalize(cross(vec3(0,1,0),c));vec3 y=cross(c,x);
  vec2 d=abs(vec2(dot(r,x),dot(r,y)))-halfsize;
  return (1.-smoothstep(-blur,blur,max(d.x,d.y)))*smoothstep(.1,.7,dot(r,c));
}
void main(){
  vec3 n=normalize(N);vec3 view=normalize(vec3(0.,0.,10.87)-P);vec3 r=reflect(-view,n);
  float fres=pow(1.-clamp(dot(n,view),0.,1.),3.);
  float light=dot(n,vec3(-.58,.73,.36));float sky=clamp(n.y*.5+.5,0.,1.);
  float key=softbox(r,normalize(vec3(-.54,.7,.46)),vec2(.37,.228),.135);
  float strip=softbox(r,normalize(vec3(.81,.39,-.35)),vec2(.105,.5),.1);
  float small=softbox(r,normalize(vec3(-.75,.35,-.68)),vec2(.093,.47),.07);
  vec3 hue=mix(vec3(1.035,.993,.98),vec3(.958,.984,1.045),sky);
  float diff=.586+.233*sky+.29*max(light,0.)+.053*light+.056*pow(max(-n.y,0.),8.);
  float kd=.11*key+.148*strip+.125*small+.092*fres;
  float band=.28+.415*smoothstep(-.12,.35,r.y)+.23*gauss((r.y+.6)*4.)+.085*r.x;
  float steel=band+.23*key+.42*strip+.31*small+.26*gauss((r.y+.09)*21.)+.14*fres;
  float ao=M.y;int id=int(M.x+.5);
  vec3 col=vec3(1.025,1.008,.965)*diff*hue+kd;
  if(id>=12){
    vec2 uv=vec2(M.x-12.,M.y);
    vec3 tint=texture2D(ceramic,uv).rgb;
    float edge=abs(uv.y-.5);float inset=1.-smoothstep(ribbonWidth-.006,ribbonWidth+.007,edge);
    float spec=gauss((edge-ribbonWidth)*293.);
    float b=dot(n,upDir);float ceiling=smoothstep(.46,.99,b);
    float ambient=.975-.21*ceiling-.32*pow(max(b,0.),12.)-.30*pow(max(-b,0.),10.);
    vec3 enamel=tint*hue*(diff+.024)+kd*.85;
    vec3 windowColor=tint*hue*(.79+.25*light+.079*sky)+vec3(.013,.017,.024)+.8*kd;
    windowColor+=.105*gauss((r.x+.7)*4.6)*smoothstep(-.48,.72,r.y);
    col=mix(enamel,windowColor,inset);
    col=mix(col,hue*(.18+.77*steel),spec*.88);
    col+=.07*gauss((edge-ribbonWidth-.013)*224.);
    ao=ambient;
  }
  if(id==9){
    col=vec3(.98,1.,.966)*diff*hue+kd;
    float d=length(L.xy+vec2(.131,.018));
    ao*=1.-.36*exp(-max(0.,d-.68)*15.)*smoothstep(.45,.6,L.z);
    ao*=1.-.26*exp(-max(0.,length(L.xy-vec2(.752,.328))-.094)*25.)*step(.59,L.z);
    ao*=1.-.2*gauss((L.z+.176)*30.);
    ao*=.77+.23*smoothstep(-.85,-.37,L.y);
  }
  if(id==1)col=hue*(steel*.84+.105);
  if(id==2)col=vec3(.047,.051,.057)*(.62+sky)+.37*kd+.027*steel;
  if(id==4)col=vec3(1.084,.382,.088)*diff+vec3(1.,.84,.4)*kd;
  if(id==5)col=vec3(.058,.063,.071)*(.84+.2*sin(length(L.xy)*740.))+.16*kd;
  if(id==7)col=hue*(steel*1.076-.043+.069*sin(r.x*3.2));
  if(id==8)col=vec3(1.,.28+.19*attention,.07)+.25*kd;
  if(id==10)col=vec3(.194,.206,.224)*(.21+.55*steel+.36*sky)+.67*kd;
  if(id==11)col=vec3(.028,.047,.067)+.32*key+.26*strip+.08*fres;
  if(id==6){
    vec2 q=L.xy/.415;float radius=length(q);
    vec2 p=q+view.xy*.15;float b=length(p);float phi=atan(p.y,p.x)+closing*1.4;
    float blades=cos(mod(phi+.392699,.785398)-.392699);
    float irisSize=mix(.43+.035*attention,0.,closing);
    float pupil=smoothstep(irisSize-.017,irisSize+.017,b*blades);
    col=vec3(.012,.018,.037)+pupil*vec3(.042,.078,.104)*(.68+.24*cos(8.*phi+5.*b));
    col+=vec3(.036,.074,.095)*gauss((b-.61)*8.)+vec3(.037,.013,.048)*gauss((b-.86)*16.);
    col+=vec3(.018,.019,.022)*(.5+.5*cos(137.*b))*smoothstep(.70,.87,b);
    col+=vec3(.018,.09,.137)*gauss((b-.69)*55.)+vec3(.07,.082,.121)*gauss((radius-.94)*55.);
    col+=vec3(.044,.132,.16)*gauss((q.y+.58)*4.)*gauss((q.x-.25)*2.);
    float box=softbox(r,normalize(vec3(-.6,.51,.69)),vec2(.262,.118),.033);
    float glint=softbox(r,normalize(vec3(.87,.11,.4)),vec2(.052,.306),.031);
    col+=vec3(.82,.92,1.)*box*(.42+.4*q.y)+glint*vec3(.22,.34,.42);
    col+=vec3(.68,.81,1.)*gauss(length(q-vec2(-.26,.25)-view.xy*.4)*19.);
    col+=vec3(.09,.09,.145)*gauss(length(q-vec2(-.11,.12)-view.xy*.4)*6.2);
    col+=vec3(.37,.17,.051)*gauss(length(q-vec2(.23,-.31)+view.xy*.13)*23.);
    col+=vec3(.042,.054,.057)*gauss((radius-.94)*25.)+vec3(.087,.063,.098)*gauss((q.y-.33)*4.);
    col*=1.-.56*smoothstep(.91,1.,radius);
  }
  gl_FragColor=vec4(clamp(col*ao,0.,1.),1.);
}
`
