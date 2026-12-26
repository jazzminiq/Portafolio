import { useMemo, useRef } from "react";
import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { ramp, passage, type Frame } from "./motion";

// Model coordinates are pixels of the original engraving. The circular
// opening is the origin. Positive z faces the reader, the rear is at z=-55.
function escutcheon() {
  const shape = new T.Shape();
  shape.moveTo(-836, 361);
  shape.lineTo(-836, -580);
  shape.lineTo(836, -580);
  shape.lineTo(836, 361);
  shape.closePath();
  const bore = new T.Path();
  const angle = Math.acos(30 / 67);
  bore.absarc(0, 0, 67, -angle, Math.PI + angle, false);
  bore.lineTo(-60, -254);
  bore.lineTo(60, -254);
  bore.closePath();
  shape.holes.push(bore);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 55,
    bevelThickness: 3.5,
    bevelSize: 3.5,
    bevelSegments: 5,
    curveSegments: 96,
  });
  geo.translate(0, 0, -55);
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, (836 + p.getX(i)) / 1672, (580 + p.getY(i)) / 941);
  return geo;
}

const metalVertex = `
varying vec3 point, face;
varying vec2 coord;
void main(){
  point=position;
  face=normal;
  coord=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const metalFragment = `
varying vec3 point, face;
varying vec2 coord;
uniform sampler2D engraving;
void main(){
  vec3 view=normalize(cameraPosition-point);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  if(point.z>3.49){
    vec3 print=texture2D(engraving,coord).rgb;
    float bronze=pow(max(dot(view,normalize(vec3(.23,.15,1.))),0.),38.);
    float line=sin(dot(point.xy,vec2(11.,6.)))*sin(dot(point.xy,vec2(-2.,8.)));
    gl_FragColor=vec4(print*(.94+.1*bronze)+.045*noise+.018*line,1.);
    return;
  }
  // Tarnished brass in the throat. Recessed rings catch the light from
  // the far room as the viewing angle changes, even while scrolling back.
  float d=-point.z;
  vec3 n=normalize(face);
  float a=atan(point.y,point.x);
  float stroke=abs(fract((d+1.)/13.75)-.5);
  float ridge=1.-smoothstep(.02,.115,stroke);
  float patina=sin(a*83.+sin(d*.42))*sin(d*6.+a*140.);
  float shade=.5+.5*dot(n,normalize(vec3(.6,-.8,.3)));
  float edge=pow(1.-abs(dot(n,view)),3.);
  float bevel=smoothstep(.05,.92,abs(n.z));
  float glow=pow(smoothstep(22.,58.,d),2.);
  vec3 base=mix(vec3(.115,.047,.024),vec3(.68,.365,.137),shade*.54+.52*glow);
  base+=vec3(.63,.435,.17)*(ridge*(.17+.55*edge)+.72*glow+.79*bevel+.25*edge);
  base+=.095*noise+.05*patina;
  gl_FragColor=vec4(base,1.);
}`;

// Project the library onto a curved gallery. The near left bookcases shift
// faster than the glass dome. At the landing pose the grid reproduces the
// flat illustration exactly, including the off-centre crop on portrait phones.
const galleryVertex = `
uniform float aspect, landing;
varying vec2 coord;
void main(){
  coord=uv;
  float w=max(1.7777778,aspect);
  float depth=3400.-1550.*pow(1.-uv.x,3.)-640.*pow(1.-uv.y,3.);
  vec2 frame=vec2((uv.x-.5)*w+.2*(w-aspect),(uv.y-.5)*w/1.7777778);
  float distance=depth+mix(178.,cameraPosition.z,landing);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(frame*distance,-depth,1.);
}`;
const galleryFragment = `
varying vec2 coord;
uniform sampler2D room;
void main(){gl_FragColor=texture2D(room,coord);}`;

export function Keyhole({
  frame,
  lock,
  archives,
}: {
  frame: Frame;
  lock: T.Texture;
  archives: T.Texture;
}) {
  const shape = useMemo(escutcheon, []);
  const brass = useMemo(() => ({ engraving: { value: lock } }), [lock]);
  const gallery = useMemo(
    () => ({
      room: { value: archives },
      aspect: { value: 1 },
      landing: { value: 0 },
    }),
    [archives],
  );
  const rear = useRef<T.ShaderMaterial>(null!);
  const group = useRef<T.Group>(null!);
  useFrame(({ camera, size }) => {
    const part = frame.position - 4;
    group.current.visible = part > 0.14 && part < 0.86;
    if (!group.current.visible) return;
    const f = passage(part);
    const ratio = size.width / size.height;
    // Logarithmic dolly keeps the apparent expansion of the opening even.
    // Continue through the rear bevel, then settle in the gallery.
    const start = Math.min(880, 1560 / ratio);
    const t = T.MathUtils.clamp((f - 0.075) / 0.65, 0, 1);
    const reach = (start + 94) * Math.exp(-3.35 * t ** 1.55) - 94;
    const z = reach + (-160 - reach) * ramp(0.69, 0.99, f);
    const x = 17 * Math.sin(Math.PI * ramp(0.12, 0.69, f));
    const y = -105 * (1 - ramp(0.15, 0.573, f));
    camera.position.set(x, y, z);
    rear.current.uniforms.aspect.value = ratio;
    rear.current.uniforms.landing.value = ramp(0.435, 0.715, f);
  });
  return (
    <group ref={group} visible={false}>
      <mesh geometry={shape}>
        <shaderMaterial
          vertexShader={metalVertex}
          fragmentShader={metalFragment}
          uniforms={brass}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <planeGeometry args={[1, 1, 56, 36]} />
        <shaderMaterial
          ref={rear}
          vertexShader={galleryVertex}
          fragmentShader={galleryFragment}
          uniforms={gallery}
        />
      </mesh>
    </group>
  );
}
