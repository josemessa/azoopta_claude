import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { useField } from 'formik';


const PhoneInputField = ({ name, label, defaultCountry = 'ES' }) => {
  const [field, meta, helpers] = useField(name);
  const { setValue } = helpers;

  return (
    <div>
      <label className="form-label">{label}</label>
      <div className={meta.touched && meta.error ? "is-invalid" : ""}>
        <PhoneInput
          international
          defaultCountry={defaultCountry}
          value={field.value}
          onChange={setValue}
          className="form-control d-flex"
        />
      </div>
      {meta.touched && meta.error ? (
        <div className="invalid-feedback d-block">{meta.error}</div>
      ) : null}
    </div>
  );
};

export default PhoneInputField;
