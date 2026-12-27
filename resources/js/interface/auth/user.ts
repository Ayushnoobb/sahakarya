export interface IUser {
    id: string;
    name: string;
    email: string;
    email_verified_at: string;
    password: string;
    remember_token: string;
    created_at: string;
    updated_at: string;
}

export interface ILoginParams {
    email: string;
    password: string;
}
