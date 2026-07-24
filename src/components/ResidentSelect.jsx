/**
 * The resident <select> shared by every live-data panel — identical option
 * formatting so the picker reads the same everywhere. Pair it with
 * useResidentPicker (src/data/useResidentPicker.js) for the derived default.
 */
export default function ResidentSelect({ residents, value, onChange, className = '' }) {
  return (
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className={`glass-input text-xs text-brand-dark px-3 py-1.5 rounded-lg ${className}`}
    >
      {residents.map((r) => (
        <option key={r.id} value={r.id}>{r.name}{r.room !== '—' ? ` · ${r.room}` : ''}</option>
      ))}
    </select>
  )
}
