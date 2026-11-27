import SakuraPetals from "./SakuraPetals";

export default function BackgroundScene() {
  return (
    <>
      <div className="scene" aria-hidden="true">
        <span className="scene-orb scene-orb--pink" />
        <span className="scene-orb scene-orb--cyan" />
        <span className="scene-orb scene-orb--gold" />
        <span className="scene-grid" />
        <span className="scene-scanlines" />
        <span className="scene-vignette" />
        <span className="scene-spark scene-spark--1" />
        <span className="scene-spark scene-spark--2" />
        <span className="scene-spark scene-spark--3" />
        <span className="scene-spark scene-spark--4" />
      </div>
      <SakuraPetals />
    </>
  );
}
