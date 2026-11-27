import { Sparkles } from "lucide-react";
import MagicCircle from "./MagicCircle";

export default function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-sigil">
        <MagicCircle size={190} />
        <Sparkles size={22} className="empty-star" />
      </div>
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}
