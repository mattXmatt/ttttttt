import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import "./PasswordButton.css";

interface PasswordToggleProps {
  onToggle: (visible: boolean) => void;
}

export default function PasswordToggle({ onToggle }: PasswordToggleProps) {
  const [visible, setVisible] = useState(false);

  const handleClick = () => {
    const newVisible = !visible;
    setVisible(newVisible);
    onToggle(newVisible);
  };

  return (
    <button
      type="button"
      className="togglePasswordButton"
      onClick={handleClick}
      aria-label={visible ? "Hide password" : "Show password"}
    >
      {visible ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );
}
