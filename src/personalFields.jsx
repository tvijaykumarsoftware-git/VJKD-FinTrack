export const PERSONAL = [
  ['fullName', 'Full name'],
  ['email', 'Email', 'email'],
  ['phone', 'Phone', 'tel'],
  ['dob', 'Date of birth', 'date'],
  ['address', 'Address'],
];

export const createEmptyPersonal = () => ({ fullName: '', email: '', phone: '', dob: '', address: '' });

export function PersonalFields({ personal, onChange }) {
  return PERSONAL.map(([key, label, type]) => (
    <label key={key} className={key === 'address' ? 'full-width' : ''}>
      <span>{label} <span className="required-mark" aria-hidden="true">*</span></span>
      {key === 'address'
        ? <textarea required rows="3" value={personal[key] || ''} onChange={(e) => onChange(key, e.target.value)} />
        : <input required type={type || 'text'} value={personal[key] || ''} onChange={(e) => onChange(key, e.target.value)} />}
    </label>
  ));
}
