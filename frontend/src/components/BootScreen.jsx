import MagicCircle from "./MagicCircle";

export default function BootScreen() {
  return (
    <div className="boot-screen">
      <div className="boot-core">
        <div className="boot-circle">
          <MagicCircle size={190} />
        </div>
        <div className="boot-brand">
          SAKURA <span>EXCHANGE</span>
        </div>
        <p className="boot-text">
          Connecting to the star magic circuit<span className="boot-dots">···</span>
        </p>
        <div className="boot-bar">
          <span />
        </div>
      </div>
    </div>
  );
}
