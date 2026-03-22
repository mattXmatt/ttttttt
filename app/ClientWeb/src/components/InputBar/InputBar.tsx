import './InputBar.css'

interface InputBarProps {
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  value?: string;
}

function InputBar({ onChange, value }: InputBarProps) {
  return (
    <div className="services_search">
      <input
        type="text"
        placeholder="Search Applets or Services"
        className="services_searchInput"
        aria-label="Search applets or services"
        onChange={onChange}
        value={value}
      />
    </div>
  )
}

export default InputBar
