export default function Loader({ label = "Consulting the magic circle" }) {
  return (
    <div className="loader">
      <span className="loader-ring" />
      <span className="loader-text">{label}</span>
    </div>
  );
}
