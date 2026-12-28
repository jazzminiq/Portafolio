import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { passage, ramp, type Frame } from "./motion";

// The binding is drawn once at print resolution. Its ornament is fixed to the
// cover so that the tooling and leather turn together around the spine.
function binding(digital: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 840;
  canvas.height = 1080;
  const c = canvas.getContext("2d")!;
  const dye = c.createLinearGradient(0, 0, 840, 80);
  const shades = digital
    ? ["#101d22", "#425766", "#122333", "#2a424b", "#132430"]
    : ["#37120e", "#8a4532", "#46160e", "#682316", "#34120f"];
  [0, 0.042, 0.077, 0.26, 1].forEach((p, i) => dye.addColorStop(p, shades[i]));
  c.fillStyle = dye;
  c.fillRect(0, 0, 840, 1080);
  const grain = c.getImageData(0, 0, 840, 1080);
  let seed = 117;
  for (let i = 0; i < grain.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const n = (seed / 2147483647 - 0.5) * 31;
    for (let j = 0; j < 3; j++) grain.data[i + j] += n;
  }
  c.putImageData(grain, 0, 0);
  const gilt = c.createLinearGradient(0, 0, 740, 960);
  ["#bf8540", "#ffdd8a", "#c39551", "#fff1b6", "#c78f3d"].forEach((color, i) =>
    gilt.addColorStop(i / 4, color),
  );
  c.fillStyle = c.strokeStyle = gilt;
  c.shadowColor = "#240e0c";
  c.shadowOffsetY = 3;
  c.shadowBlur = 2;
  for (const [inset, width] of [
    [34, 3],
    [45, 6],
    [64, 1.7],
  ]) {
    c.lineWidth = width;
    c.strokeRect(40 + inset, inset, 800 - 2 * inset, 1080 - 2 * inset);
  }
  c.lineWidth = 3;
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      c.save();
      c.translate(440 + 335 * x, 540 + 475 * y);
      c.scale(-x, -y);
      c.stroke(
        new Path2D(
          "M0 180 Q10 104 40 108 C96 114 86 157 61 145 C44 137 63 122 66 134 M180 0 Q104 10 108 40 C114 96 157 86 145 61 C137 44 122 63 134 66 M0 0 Q15 80 101 101 Q80 15 0 0 Z M20 20 L125 125",
        ),
      );
      c.fill(
        new Path2D(
          "M5 70 Q70 88 21 33 Q50 90 5 70 M70 5 Q88 70 33 21 Q90 50 70 5 M113 113 Q141 120 139 139 Q120 142 113 113",
        ),
      );
      c.restore();
    }
  c.translate(440, 540);
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24);
    c.beginPath();
    c.moveTo(0, -199);
    c.lineTo(0, i % 4 === 0 ? -242 : -212);
    c.stroke();
  }
  for (const radius of [175, 191]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, 2 * Math.PI);
    c.stroke();
  }
  c.textAlign = "center";
  c.font = "36px Georgia, serif";
  c.fillText(digital ? "E X   L I B R I S" : "M I   C A M I N O", 0, -310);
  c.font = "italic 201px Georgia,serif";
  c.fillText("JV", -12, 57);
  c.font = "44px Georgia,serif";
  c.fillText(digital ? "V" : "I", 0, 344);
  c.font = "66px Georgia,serif";
  c.fillText("⚜", 0, 426);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function bookplate(place: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 816;
  const c = canvas.getContext("2d")!;
  c.translate(320, 370);
  c.strokeStyle = "#905420";
  c.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    c.beginPath();
    c.ellipse(0, 0, 142, 73, 0, 0, 2 * Math.PI);
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, 148, 0, 2 * Math.PI);
  c.stroke();
  c.fillStyle = "#8b2417";
  c.textAlign = "center";
  c.font = "95px Georgia,serif";
  c.fillText("⚜", 0, 32);
  c.font = 'italic 73px "EB Garamond",Georgia,serif';
  c.fillStyle = "#46200d";
  c.fillText(place, 0, 251);
  return new T.CanvasTexture(canvas);
}

const leafVertex = `
varying vec2 paper;
varying float light;
uniform float turn, order;
void main(){
  paper=uv;
  float t=turn*(3.04-.33*order);
  // Sweep a circular arc through the spine. Its length stays constant
  // while its curvature increases during the middle of a page turn.
  float k=.001+.97*sin(t)*(.9+.2*uv.y);
  float a=t+k*.48;
  float b=a-k*uv.x;
  vec3 p=vec3(273.*(sin(a)-sin(b))/k,348.*(uv.y-.5),273.*(cos(b)-cos(a))/k);
  p.z+=turn*(3.+40.*order);
  light=.77+.21*abs(cos(b))-.19*sin(t)*uv.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const paperFragment = `
uniform sampler2D emblem;
varying vec2 paper;
varying float light;
void main(){
  float u=paper.x;
  vec2 d=min(paper,1.-paper);
  float edge=min(d.x,d.y*.78);
  float gold=1.-smoothstep(.002,.005,abs(edge-.039));
  float fleck=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  float shade=.73+.27*smoothstep(0.,.19,u)-.07*pow(1.-edge,25.);
  vec3 col=mix(vec3(1.,.895,.729),vec3(.63,.42,.18),gold);
  if(!gl_FrontFacing){
    vec4 foil=texture2D(emblem,vec2(1.-paper.x,paper.y));
    col=mix(col,foil.rgb,foil.a);
  }
  gl_FragColor=vec4(col*(shade*light)+fleck*.041,1.);
}`;
function Leaf({
  frame,
  delay,
  stamp,
}: {
  frame: Frame;
  delay: number;
  stamp: T.Texture;
}) {
  const leaf = useRef<T.ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({
      turn: { value: 0 },
      order: { value: delay },
      emblem: { value: stamp },
    }),
    [delay, stamp],
  );
  useFrame(() => {
    const f = passage(frame.position % 1);
    leaf.current.uniforms.turn.value = ramp(0.2 + delay, 0.48 + delay, f);
  });
  return (
    <mesh position={[0, 0, 22 - delay * 20]} frustumCulled={false}>
      <planeGeometry args={[1, 1, 50, 6]} />
      <shaderMaterial
        ref={leaf}
        side={T.DoubleSide}
        uniforms={uniforms}
        vertexShader={leafVertex}
        fragmentShader={paperFragment}
      />
    </mesh>
  );
}

const sideVertex = `varying vec3 p;void main(){
p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const sideFragment = `varying vec3 p;void main(){
float layer=.9+.055*sin(p.z*6.)+.028*cos(p.z*19.);
float cover=smoothstep(17.,18.,p.z);
gl_FragColor=vec4(mix(vec3(.84,.63,.4)*layer,vec3(1.,.902,.747),cover)*(.72+.28*smoothstep(-135.,-92.,p.x)),1.);}`;
const printVertex = `varying vec2 coord;void main(){
coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export function Volume({
  frame,
  studio,
  future,
}: {
  frame: Frame;
  studio: T.Texture;
  future: T.Texture;
}) {
  const [mala, lima] = useMemo(() => [bookplate("Mala"), bookplate("Lima")], []);
  useEffect(() => () => {
    mala.dispose();
    lima.dispose();
  }, [mala, lima]);
  const covers = useMemo(() => [binding(false), binding(true)], []);
  useEffect(() => () => covers.forEach((tex) => tex.dispose()), [covers]);
  const print = useMemo(() => ({ plate: { value: studio } }), [studio]);
  const photo = useRef<T.ShaderMaterial>(null!);
  const leather = useRef<T.MeshBasicMaterial>(null!);
  const hinge = useRef<T.Group>(null!);
  const book = useRef<T.Group>(null!);
  useFrame(({ camera, size }) => {
    const n = Math.floor(frame.position);
    const f = passage(frame.position - n);
    book.current.visible = (n === 1 || n === 5) && f > 0 && f < 1;
    if (!book.current.visible) return;
    const digital = n === 5;
    const aspect = size.width / size.height;
    const arrive = ramp(0, 0.24, f);
    const open = ramp(0.175, 0.47, f);
    const push = ramp(0.45, 0.81, f);
    hinge.current.rotation.y = -open * 3.06;
    leather.current.map = covers[Number(digital)];
    photo.current.uniforms.plate.value = digital ? future : studio;
    const tilt = 1 - ramp(0.15, 0.735, f);
    book.current.rotation.set(
      -0.24 * tilt,
      0.26 * tilt,
      (digital ? 1 : -1) * (0.22 - 0.17 * arrive) * tilt,
    );
    // At the last frame the camera frustum fits the mounted photograph
    // exactly. Its horizontal crop matches the responsive chapter underneath.
    const focus =
      aspect <= 0.55 ? 0.94 : aspect <= 0.88 ? 0.87 : digital ? 0.73 : 0.74;
    const final = Math.min(135, 240 / aspect);
    const wide = Math.max(565, (405 + 205 * open) / aspect);
    const distance = wide * (1.46 - 0.46 * arrive);
    const depth = distance * Math.pow(final / distance, push);
    const x =
      (140 - 105 * open + (digital ? 125 : -125) * (1 - arrive)) * (1 - push) +
      (140 + (focus - 0.5) * (240 - final * aspect)) * push;
    camera.position.set(x, 105 * (1 - arrive), depth + 19.5);
  });
  return (
    <group ref={book} visible={false}>
      <mesh position={[140, 0, -21]}>
        <boxGeometry args={[280, 360, 6]} />
        <meshBasicMaterial toneMapped={false} color="#481910" />
      </mesh>
      <mesh position={[136, 0, 0]}>
        <boxGeometry args={[272, 348, 36]} />
        <shaderMaterial
          vertexShader={sideVertex}
          fragmentShader={sideFragment}
        />
      </mesh>
      <mesh position={[140, 0, 18.45]}>
        <planeGeometry args={[247, 142]} />
        <meshBasicMaterial color="#ad7c43" toneMapped={false} />
      </mesh>
      <mesh position={[140, 0, 19]}>
        <planeGeometry args={[245, 140]} />
        <meshBasicMaterial color="#fff6d9" toneMapped={false} />
      </mesh>
      <mesh position={[140, 0, 19.5]}>
        <planeGeometry args={[240, 135]} />
        <shaderMaterial
          ref={photo}
          vertexShader={printVertex}
          uniforms={print}
          fragmentShader={`
        varying vec2 coord;uniform sampler2D plate;
        void main(){gl_FragColor=texture2D(plate,coord);}
      `}
        />
      </mesh>
      <mesh position={[25, -134, 19.5]}>
        <planeGeometry args={[12, 124]} />
        <meshBasicMaterial color="#921d20" toneMapped={false} />
      </mesh>
      <group ref={hinge} position={[0, 0, 23]}>
        <mesh position={[140, 0, 3]}>
          <boxGeometry args={[280, 360, 6]} />
          <meshBasicMaterial color="#532719" toneMapped={false} />
        </mesh>
        <mesh position={[140, 0, 6.05]}>
          <planeGeometry args={[280, 360]} />
          <meshBasicMaterial ref={leather} map={covers[0]} toneMapped={false} />
        </mesh>
        <mesh position={[140, 0, -0.05]} rotation-y={Math.PI}>
          <planeGeometry args={[267, 347]} />
          <meshBasicMaterial color="#e7c797" toneMapped={false} />
        </mesh>
      </group>
      <Leaf stamp={mala} frame={frame} delay={0.038} />
      <Leaf stamp={lima} frame={frame} delay={0.084} />
    </group>
  );
}
