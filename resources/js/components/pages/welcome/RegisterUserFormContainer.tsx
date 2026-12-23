import { RegisterForm } from '@/components/element/Register';

export default function RegisterUserFormContainer({ onLogin }: { onLogin: () => void }) {
    return <RegisterForm onLogin={onLogin} />;
}
