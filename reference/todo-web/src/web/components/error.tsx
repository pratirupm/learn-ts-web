import type { FC } from 'hono/jsx';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
import { buttonVariants } from '../../../components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../../../components/ui/card';

type ErrorPageProps = {
  status: number;
  message: string;
  requestId: string;
};

export const ErrorPage: FC<ErrorPageProps> = ({ status, message, requestId }) => (
  <Card class="mx-auto max-w-xl">
    <CardHeader>
      <CardTitle>{status}</CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Alert variant="destructive">
        <AlertTitle>Something went wrong</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
      <p class="text-sm text-muted-foreground">
        Request <code class="font-mono text-xs">{requestId}</code>
      </p>
    </CardContent>
    <CardFooter>
      <a href="/tasks" class={buttonVariants({ variant: 'outline', size: 'sm' })}>
        Back to tasks
      </a>
    </CardFooter>
  </Card>
);
