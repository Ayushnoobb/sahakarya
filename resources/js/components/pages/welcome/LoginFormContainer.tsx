import { LoginForm } from '@/components/element/Login';

export default function LoginFormContainer({ onRegister }: { onRegister: () => void }) {
    return <LoginForm onRegister={onRegister} />;
}
