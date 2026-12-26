import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { envelope, modelAt, passage, ramp, type Frame } from "./motion";
import { Atlas } from "./Atlas";
import { Volume } from "./Volume";
import { Keyhole } from "./Keyhole";
const { sin, cos, PI } = Math;
type Props = {
  paused: boolean;
  progress: { current: Frame };
  ready: () => void;
};

// Reproject the print from the original eye position onto the stonework.
// The source plate is 1672 x 941, with a horizon at y=775.
const inkVertex = `
varying vec3 source;
varying float vault;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  source=world.xyz;
  vault=abs(modelMatrix[3].z+1000.)<.1?1.:0.;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const inkFragment = `
uniform sampler2D plate, beyond;
uniform float time;
uniform float advance;
varying vec3 source;
varying float vault;
float lamp(vec2 p, vec2 center, float radius) {
  vec2 v=(p-center)/radius;
  return exp(-dot(v,v))*(.70+.14*sin(time*3.1+center.x)+.07*sin(time*8.7));
}
void main(){
  vec2 p=vec2(836.,775.)+vec2(source.x,-source.y)*1000./(-source.z);
  vec2 tex=vec2(p.x/1672.,1.-p.y/941.);
  vec3 base=mix(texture2D(plate,tex).rgb,texture2D(beyond,tex).rgb,smoothstep(1001.,1095.,-source.z));
  // Reinstate engraved stone joints on surfaces revealed by the travelling camera.
  vec2 stone=vec2(source.x,source.z)/vec2(39.,21.);
  float row=floor(stone.y);
  stone.x+=.5*mod(row,2.);
  vec2 cell=abs(fract(stone)-.5);
  vec2 line=smoothstep(vec2(.47),vec2(.51),cell);
  float paving=max(line.x,line.y)*(1.-smoothstep(750.,2250.,-source.z));
  if(abs(source.y+24.)<.01){
    // Sample the textured foreground of the street in paving coordinates
    // instead of stretching a few distant pixels over the entire road.
    vec2 detail=vec2(.5+.26*sin(source.x*.012),.082+.056*sin(source.z*.019));
    vec3 cobble=texture2D(plate,detail).rgb;
    float nearEye=1.-smoothstep(60.,450.,cameraPosition.z-source.z);
    base=mix(base,cobble,.405*advance*nearEye);
    base*=1.-.18*paving*advance;
  }
  if(vault>.5 && source.z < -1000.1){
    // The original view has no information under the bridge. Continue
    // the cross-hatched masonry around the inner curve of the arch.
    vec2 pillar=vec2((source.x-22.)/168.,(source.y-108.)/57.);
    float arc=atan(max(.0,pillar.y),pillar.x);
    float along=arc*5.+max(0.,108.-source.y)/27.;
    float course=(-source.z-1000.)/23.75;
    float joint=step(.933,max(fract(course),fract(along+.5*mod(floor(course),2.))));
    float grooves=sin(23.*along-41.*course)*sin(17.*along+13.*course);
    float shade=.78+.14*cos(1.57*course)-.19*joint+.045*grooves;
    vec2 block=vec2(.324+.032*sin(along*1.17),.19+.078*cos(course*1.32));
    vec3 etching=texture2D(plate,block).rgb;
    base=mix(vec3(.79,.627,.478),etching,.42)*shade;
  }
  float light=lamp(p,vec2(317.,339.),57.)+lamp(p,vec2(1297.,473.),44.)+
    lamp(p,vec2(606.,625.),21.)+lamp(p,vec2(1099.,658.),22.)+lamp(p,vec2(968.,745.),41.);
  vec2 screen=gl_FragCoord.xy;
  float grain=fract(52.982*fract(dot(screen,vec2(.06711,.005837))));
  float hatch=sin(screen.x*.91+screen.y*1.43)*sin(screen.y*.29);
  base+=vec3(.23,.113,.022)*light*(.55+advance)+(.025*grain-.0125+.014*hatch)*advance;
  gl_FragColor=vec4(base,1.);
}`;

function Street({ progress, ready }: Props) {
  const { scene } = useLoader(GLTFLoader, "/art/pont.glb");
  const bridge = (scene.children[0] as T.Mesh).geometry;
  const [plate, portrait, beyond] = useLoader(T.TextureLoader, [
    "/art/street.webp",
    "/art/bob.webp",
    "/art/far.webp",
  ]);
  plate.anisotropy = beyond.anisotropy = 4;
  portrait.colorSpace = T.SRGBColorSpace;
  const uniforms = useMemo(
    () => ({
      beyond: { value: beyond },
      plate: { value: plate },
      time: { value: 0 },
      advance: { value: 0 },
    }),
    [plate, beyond],
  );
  const material = useMemo(
    () =>
      new T.ShaderMaterial({
        vertexShader: inkVertex,
        fragmentShader: inkFragment,
        side: T.DoubleSide,
        uniforms,
      }),
    [uniforms],
  );
  useEffect(() => () => material.dispose(), [material]);
  const figure = useRef<T.Group>(null!);
  const stride = useRef<T.Group>(null!);
  const walkingUniform = useMemo(
    () => ({ person: { value: portrait }, walk: { value: 0 } }),
    [portrait],
  );
  const feet = useRef<T.Group>(null!);
  const scarf = useRef<T.ShaderMaterial>(null!);
  const body = useRef<T.ShaderMaterial>(null!);
  const fabric = useMemo(
    () => ({ time: { value: 0 }, ratio: { value: 1 }, progress: { value: 0 } }),
    [],
  );
  const street = useRef<T.Group>(null!);
  const announce = useRef(false);
  useFrame(({ camera, size, clock }) => {
    if (!announce.current) {
      announce.current = true;
      ready();
    }
    const t = clock.elapsedTime,
      p = progress.current.cover;
    street.current.visible = p < 0.96;
    if (!street.current.visible) return;
    const travel = ramp(0.12, 0.93, p),
      z = travel * 1150;
    const aspect = size.width / size.height;
    const eye = camera as T.PerspectiveCamera;
    eye.position.set(19 * travel, 0, -z);
    eye.updateProjectionMatrix();
    const mat = eye.projectionMatrix.elements;
    mat[0] = 2000 / Math.min(1672, Math.max(680, aspect * 941));
    mat[5] = 2000 / 941;
    mat[9] = (2 * (775 - 235 * ramp(0.13, 0.73, p))) / 941 - 1;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    uniforms.time.value = t;
    uniforms.advance.value = ramp(0.03, 0.25, p);
    // Preserve ground contact as the figure walks away and the camera follows.
    const walking = ramp(0.18, 0.42, p);
    const depth = 202 + 139 * walking + z;
    // Stride follows distance in both directions, independent of frame rate.
    const step = walking * 2.6 + travel * 11.3;
    const drift = sin(step) * walking;
    body.current.uniforms.walk.value = walking;
    figure.current.scale.x = Math.max(1, Math.min(1.5, 680 / (aspect * 941)));
    feet.current.visible = walking > 0.1;
    figure.current.position.set(19 * travel + drift * 0.98, -24, -depth);
    stride.current.position.y = walking * (0.42 - 0.42 * cos(step * 2));
    feet.current.children.forEach((leg, i) => {
      const side = i === 0 ? 1 : -1;
      leg.position.set(
        side * 1.1,
        Math.max(0, side * drift) * 2.5,
        side * 4.3 * cos(step) * walking - 6,
      );
      leg.rotation.x = side * drift * 0.12;
    });
    scarf.current.uniforms.time.value = t;
    scarf.current.uniforms.progress.value = p;
    scarf.current.uniforms.ratio.value = Math.min(1, aspect / 1.55);
  });
  return (
    <group ref={street}>
      <mesh position={[0, 0, -1000]} geometry={bridge} material={material} />
      <mesh position={[-180, 0, -3000]} rotation-y={PI / 2} material={material}>
        <planeGeometry args={[6000, 10000]} />
      </mesh>
      <mesh position={[226, 0, -3000]} rotation-y={-PI / 2} material={material}>
        <planeGeometry args={[6000, 10000]} />
      </mesh>
      <mesh position={[0, -24, -3000]} rotation-x={-PI / 2} material={material}>
        <planeGeometry args={[1000, 6000]} />
      </mesh>
      <mesh position={[0, 0, -5900]} material={material}>
        <planeGeometry args={[20000, 15000]} />
      </mesh>
      <group ref={figure}>
        <mesh position={[0, 0.1, 0]} rotation-x={-PI / 2}>
          <circleGeometry args={[7, 32]} />
          <meshBasicMaterial color="#442817" transparent opacity={0.16} />
        </mesh>
        <group ref={feet}>
          {[-1, 1].map((i) => (
            <group key={i}>
              <mesh position={[0, 9, 0]}>
                <cylinderGeometry args={[1.44, 0.94, 9, 14]} />
                <meshBasicMaterial color="#85543a" />
              </mesh>
              <mesh position={[0, 3.1, 0]}>
                <cylinderGeometry args={[1.42, 1.07, 5.7, 14]} />
                <meshBasicMaterial color="#36251b" />
              </mesh>
              <mesh position={[0, 1, -0.8]} scale={[1.18, 1, 2.54]}>
                <sphereGeometry args={[1, 12, 10]} />
                <meshBasicMaterial color="#211911" />
              </mesh>
            </group>
          ))}
        </group>
        <group ref={stride}>
          <mesh position={[0, 27.3, 0]}>
            <planeGeometry args={[29, 58]} />
            <shaderMaterial
              ref={body}
              uniforms={walkingUniform}
              vertexShader={`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
              fragmentShader={`varying vec2 coord; uniform sampler2D person; uniform float walk; void main(){
       vec4 c=texture2D(person,coord);
       if(c.a<.42 || (walk>.1 && (coord.y<.194 || (coord.y<.231 && c.r>c.g*1.52 && c.r>.21))))discard;
       gl_FragColor=vec4(c.rgb,1.);
       #include <colorspace_fragment>
      }`}
            />
          </mesh>
          <mesh frustumCulled={false}>
            <planeGeometry args={[1, 1, 144, 12]} />
            <shaderMaterial
              side={T.DoubleSide}
              ref={scarf}
              uniforms={fabric}
              vertexShader={`varying vec2 st; varying vec3 pt;
              uniform float time,ratio,progress;
              void main(){
                st=uv;
                float u=uv.x,v=1.-2.*uv.y;
                float wave=sin(11.*u-time*1.6+progress*6.);
                float cy=46.-9.*(1.-exp(-u*10.))+sin(15.*u-2.3-time*.62)*4.5*max(.45,ratio)*min(1.,u*6.)+wave*1.2*u;
                float width=.14+(1.-u)*(.8+4.93*sin(min(1.,u*2.25)*3.14159)+3.5*exp(-(u-.44)*(u-.44)/.043));
                float roll=.3+cos(u*12.-time*1.25)*.84;
                float fold=sin(v*5.+u*10.-time)*.15;
                pt=vec3(1.-u*(151.*ratio+22.),cy+v*width*cos(roll)+fold*width*.45,1.+u*12.+v*width*sin(roll)+fold*width+wave*u*3.);
                gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
              }`}
              fragmentShader={`varying vec2 st;varying vec3 pt;
      void main(){
       vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
       float edge=min(st.y,1.-st.y);
       float tooth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.98,78.23)))*43758.54);
       float shade=.22+.64*abs(dot(n,normalize(vec3(.15,.6,.75))))+.15*sin(st.y*14.+st.x*30.)+.24*tooth;
       shade+=.09*sin(st.y*158.+tooth*1.8+st.x*140.);shade*=.58+.32*smoothstep(0.,.06,edge);
       gl_FragColor=vec4(mix(vec3(.23,.017,.029),vec3(.82,.095,.091),shade),1.);
      }`}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// Share the cover's renderer. Only the active model is submitted, and
// chapter frames are requested by the scroll timeline, never by an idle loop.
function PassageStage({ frame }: { frame: Frame }) {
  const { gl, camera, scene, invalidate } = useThree();
  const world = useMemo(
    () => gl.domElement.closest<HTMLElement>(".world")!,
    [gl],
  );
  const models = useRef<T.Group>(null!);
  const textures = useLoader(T.TextureLoader, [
    "/art/studio.webp",
    "/art/atlas.webp",
    "/art/lock.webp",
    "/art/archives.webp",
    "/art/future.webp",
  ]);
  const [studio, map, lock, archives, future] = textures;
  useEffect(() => {
    // Compile once. Stagger GPU uploads so the first close-up does not
    // have to decode and upload several full-page prints in one frame.
    void gl.compileAsync(models.current, camera, scene);
    const timers = textures.map((texture, i) =>
      window.setTimeout(() => gl.initTexture(texture), 120 * (i + 1)),
    );
    frame.invalidate = invalidate;
    invalidate();
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      delete frame.invalidate;
    };
  }, [frame, gl, textures, scene, camera, invalidate]);
  useFrame(({ size }) => {
    if (frame.cover < 0.96 && !world.dataset.model) return;
    const model = modelAt(frame.position);
    const f = passage(frame.position % 1);
    if (!model) {
      if (world.dataset.model) {
        delete world.dataset.model;
        world.style.removeProperty("opacity");
      }
      return;
    }
    if (world.dataset.model !== model) world.dataset.model = model;
    if (model === "lock")
      world.style.setProperty("--iris", String(ramp(0.018, 0.235, f)));
    world.style.opacity = String(
      model === "atlas"
        ? envelope(f)
        : model === "lock"
          ? ramp(0.005, 0.062, f) * (1 - ramp(0.717, 0.84, f))
          : ramp(0, 0.168, f) * (1 - ramp(0.811, 0.88, f)),
    );
    const lens = camera as T.PerspectiveCamera;
    lens.fov = (2 * Math.atan(0.5) * 180) / Math.PI;
    lens.aspect = size.width / size.height;
    lens.updateProjectionMatrix();
  }, -1);
  return (
    <group ref={models}>
      <Atlas map={map} frame={frame} />
      <Keyhole lock={lock} archives={archives} frame={frame} />
      <Volume studio={studio} future={future} frame={frame} />
    </group>
  );
}

export default function Scene(props: Props) {
  return (
    <Canvas
      frameloop={props.paused ? "demand" : "always"}
      camera={{ near: 1, far: 12000 }}
      dpr={[1, 1.4]}
      gl={{ antialias: true, alpha: true }}
      aria-hidden
    >
      <Suspense fallback={null}>
        <Street {...props} />
      </Suspense>
      <Suspense fallback={null}>
        <PassageStage frame={props.progress.current} />
      </Suspense>
    </Canvas>
  );
}
