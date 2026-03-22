import "./Event_box.css";

interface EventBoxProps {
  title: string;
}

export default function EventBox({ title }: EventBoxProps) {
  return (
    <div className="event_box">
      <p className="event_title">{title}</p>
    </div>
  );
}
