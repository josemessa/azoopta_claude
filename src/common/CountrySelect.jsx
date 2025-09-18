import Select from "react-select";
import countryList from "react-select-country-list";
import { useField } from "formik";
const CountrySelectField = ({ label, name }) => {
    const options = countryList().getData();
    const [field, meta, helpers] = useField(name);
    const { setValue } = helpers;
  
    return (
      <div>
        <label className="form-label">{label}</label>
        <Select
          options={options}
          value={options.find(option => option.value === field.value)}
          onChange={option => setValue(option.value)}
          placeholder="Selecciona un país"
        />
        {meta.touched && meta.error ? (
          <div className="text-danger small">{meta.error}</div>
        ) : null}
      </div>
    );
  };
  
  export default CountrySelectField;