export const vertex = `
attribute vec3 position, normal;
attribute vec2 surface;
uniform mat4 model;
uniform vec2 scale;
varying vec3 P, N, local;
varying vec2 uv;
void main(){
  P = (model * vec4(position, 1.)).xyz;
  N = mat3(model) * normal;
  local = position;
  uv = surface;
  gl_Position = vec4(P.xy * scale, -P.z * .11, 1. - P.z * .092);
}
`

// The GLB comes with a single unlit atlas. Keep the printed markings and
// shade the enamel, brushed trim and two glass lenses under the same lights.
export const fragment = `
precision highp float;
uniform sampler2D atlas;
uniform vec3 headUp, groundUp;
varying vec3 P, N, local;
varying vec2 uv;
float bell(float x){ return exp(-x*x); }
float box(vec3 r, vec3 dir, vec2 size, float blur){
  vec3 side = normalize(cross(vec3(0.,1.,0.), dir));
  vec2 d = abs(vec2(dot(r,side), dot(r,cross(dir,side)))) - size;
  return (1.-smoothstep(-blur,blur,max(d.x,d.y))) * step(.1,dot(r,dir));
}
void main(){
  vec3 n = normalize(N), v = normalize(vec3(0.,0.,10.87) - P), r = reflect(-v,n);
  vec3 printColor = texture2D(atlas,uv).rgb;
  float sky = .5 + .5*n.y;
  float light = dot(n,normalize(vec3(-.56,.75,.43)));
  float edge = pow(1.-clamp(dot(n,v),0.,1.),3.);
  float soft = box(r,normalize(vec3(-.64,.74,.4)),vec2(.38,.23),.135);
  float strip = box(r,normalize(vec3(.82,.35,-.45)),vec2(.105,.51),.09);
  float spec = .13*soft + .15*strip + .12*edge;
  float diffuse = .57 + .24*sky + .28*max(light,0.) + .075*light + .07*pow(max(-n.y,0.),6.);
  vec3 hue = mix(vec3(1.045,1.,.965),vec3(.966,.985,1.025),sky);
  float orange = smoothstep(.2,.69,printColor.r-printColor.b);
  float metal = (1.-orange)*(1.-smoothstep(.69,.92,printColor.r));
  vec3 paint = mix(printColor,vec3(1.025,.46,.075),orange);
  vec3 color = paint*hue*diffuse + spec;
  float bands = .39 + .57*smoothstep(-.19,.23,r.y) + .24*bell((r.y+.67)*5.);
  color = mix(color,paint*bands*hue + 1.6*spec + .085*bell((r.y+.12)*19.),metal*.79);

  if(length(local) < 1.006) {
    // The shadow on the ball follows the magnetic bearing, not its spinning UVs.
    float above = max(0.,dot(n,headUp));
    float below = max(0.,-dot(n,groundUp));
    color *= 1. - .18*pow(above,4.) - .55*pow(above,14.) - .46*pow(below,11.);
  } else {
    color *= .69 + .31*smoothstep(.974,1.15,local.y);
    if(local.y>1.73) color = mix(color,vec3(.21,.22,.24)+.15*sky+spec,.78);
    if(uv.y>.72 && uv.y<.77 && local.z>.34) {
      vec2 q = vec2(local.x, dot(local-vec3(0.,1.406,.453),vec3(0.,.49,-.872))) / .133;
      float radius = length(q);
      color = vec3(.025,.037,.052) + vec3(.028,.042,.064)*sky + .072*edge;
      color += .53*box(r,normalize(vec3(-.48,.71,.52)),vec2(.31,.16),.075);
      color += .31*box(r,normalize(vec3(.88,.27,.42)),vec2(.075,.35),.07);
      color += vec3(.09,.16,.21)*bell((radius-.81)*17.);
      color += vec3(.96,.17,.044)*bell(length(q-vec2(.17,-.08))*9.);
      color += vec3(.8,.86,.98)*bell(length(q-vec2(-.32,.36))*12.);
    }
  }
  // Preserve a soft contour where the white shell meets the pale page.
  gl_FragColor = vec4(min(color,vec3(.992))*(1.-.105*edge),1.);
}
`
