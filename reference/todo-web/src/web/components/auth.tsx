import type { Child, FC, PropsWithChildren } from 'hono/jsx';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
import { Button, buttonVariants } from '../../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';

type AuthCardProps = PropsWithChildren<{
  title: string;
  description: string;
  error?: string;
  notice?: string;
  footer?: Child;
}>;

function AuthCard({ title, description, error, notice, footer, children }: AuthCardProps) {
  return (
    <Card class="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Check the form</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {notice ? (
          <Alert>
            <AlertTitle>Notice</AlertTitle>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        ) : null}
        {children}
      </CardContent>
      {footer ? <CardFooter class="text-sm text-muted-foreground">{footer}</CardFooter> : null}
    </Card>
  );
}

type SignupProps = {
  csrfToken: string;
  error?: string;
  email?: string;
};

export const SignupPage: FC<SignupProps> = ({ csrfToken, error, email = '' }) => (
  <AuthCard
    title="Create an account"
    description="Your tasks stay private to this account."
    error={error}
    footer={
      <span>
        Already have an account?{' '}
        <a class="underline underline-offset-2" href="/login">
          Log in
        </a>
      </span>
    }
  >
    <form method="post" action="/signup" class="flex flex-col gap-4">
      <input type="hidden" name="csrf_token" value={csrfToken} />
      <div class="flex flex-col gap-2">
        <Label for="email">Email</Label>
        <Input id="email" name="email" type="email" value={email} autocomplete="email" required />
      </div>
      <div class="flex flex-col gap-2">
        <Label for="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autocomplete="new-password"
          minlength={12}
          required
        />
        <p class="text-xs text-muted-foreground">Use at least 12 characters.</p>
      </div>
      <Button type="submit">Create account</Button>
    </form>
  </AuthCard>
);

type LoginProps = {
  csrfToken: string;
  error?: string;
  notice?: string;
  email?: string;
  next?: string;
};

export const LoginPage: FC<LoginProps> = ({
  csrfToken,
  error,
  notice,
  email = '',
  next = '/tasks',
}) => (
  <AuthCard
    title="Log in"
    description="Welcome back."
    error={error}
    notice={notice}
    footer={
      <span class="flex flex-wrap gap-x-4 gap-y-1">
        <a class="underline underline-offset-2" href="/signup">
          Create an account
        </a>
        <a class="underline underline-offset-2" href="/forgot-password">
          Forgot password?
        </a>
      </span>
    }
  >
    <form method="post" action="/login" class="flex flex-col gap-4">
      <input type="hidden" name="csrf_token" value={csrfToken} />
      <input type="hidden" name="next" value={next} />
      <div class="flex flex-col gap-2">
        <Label for="email">Email</Label>
        <Input id="email" name="email" type="email" value={email} autocomplete="email" required />
      </div>
      <div class="flex flex-col gap-2">
        <Label for="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autocomplete="current-password"
          required
        />
      </div>
      <Button type="submit">Log in</Button>
    </form>
  </AuthCard>
);

export const ForgotPage: FC<{ csrfToken: string; error?: string; email?: string }> = ({
  csrfToken,
  error,
  email = '',
}) => (
  <AuthCard
    title="Reset your password"
    description="If the address is registered, we will send a reset link."
    error={error}
    footer={
      <a class="underline underline-offset-2" href="/login">
        Back to log in
      </a>
    }
  >
    <form method="post" action="/forgot-password" class="flex flex-col gap-4">
      <input type="hidden" name="csrf_token" value={csrfToken} />
      <div class="flex flex-col gap-2">
        <Label for="email">Email</Label>
        <Input id="email" name="email" type="email" value={email} autocomplete="email" required />
      </div>
      <Button type="submit">Send reset link</Button>
    </form>
  </AuthCard>
);

export const ResetPage: FC<{ csrfToken: string; token: string; error?: string }> = ({
  csrfToken,
  token,
  error,
}) => (
  <AuthCard title="Choose a new password" description="The link works once." error={error}>
    <form method="post" action={`/reset-password/${token}`} class="flex flex-col gap-4">
      <input type="hidden" name="csrf_token" value={csrfToken} />
      <div class="flex flex-col gap-2">
        <Label for="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autocomplete="new-password"
          minlength={12}
          required
        />
        <p class="text-xs text-muted-foreground">Use at least 12 characters.</p>
      </div>
      <Button type="submit">Set new password</Button>
    </form>
  </AuthCard>
);

export const MessagePage: FC<{
  title: string;
  message: string;
  link?: string;
  linkText?: string;
}> = ({ title, message, link = '/login', linkText = 'Back to log in' }) => (
  <Card class="mx-auto max-w-md">
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{message}</CardDescription>
    </CardHeader>
    <CardFooter>
      <a href={link} class={buttonVariants({ variant: 'outline', size: 'sm' })}>
        {linkText}
      </a>
    </CardFooter>
  </Card>
);
