import { Button } from '../ui/button';

interface IButton {
    type: 'submit';
    variant?: 'default' | 'outline' | 'ghost' | 'secondary' | 'destructive' | 'link' | 'outline';
    isLoading: boolean;
    isDisabled: boolean;
}

const AppButton = ({ type, isLoading, isDisabled, variant }: IButton) => {
    return (
        <Button type={type} disabled={isLoading || isDisabled} variant={variant || 'default'}>
            {isLoading ? 'Loading...' : 'Login'}
        </Button>
    );
};

export default AppButton;
