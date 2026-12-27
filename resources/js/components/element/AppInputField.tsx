import { Field, FieldError, FieldLabel } from '../ui/field';
import { Input } from '../ui/input';

interface IAppInputFieldProps {
    name: string;
    id: string;
    label: string;
    type: string;
    placeholder: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    error?: string;
    required: boolean;
}

const AppInputField: React.FC<IAppInputFieldProps> = ({
    name,
    id,
    label,
    type,
    placeholder,
    value,
    onChange,
    error,
    required,
}) => {
    return (
        <div>
            <Field>
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                <Input
                    id={id}
                    type={type}
                    placeholder={placeholder}
                    required={required}
                    name={name}
                    value={value}
                    onChange={onChange}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                />
                {error && (
                    <FieldError id={`${id}-error`} role="alert">
                        {error}
                    </FieldError>
                )}
            </Field>
        </div>
    );
};

export default AppInputField;
