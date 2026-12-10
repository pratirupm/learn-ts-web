import type { FC } from 'hono/jsx';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card';
import { Checkbox } from '../../../components/ui/checkbox';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import type { ApiToken } from '../../db/schema';

function dateLabel(seconds: number | null): string {
  if (!seconds) return 'never';
  return new Date(seconds * 1000).toLocaleDateString('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function scopeBadges(token: ApiToken) {
  const scopes = token.scopes.split(' ').filter(Boolean);
  return scopes.map((scope) => (
    <Badge variant={scope === 'todos:write' ? 'default' : 'secondary'}>{scope}</Badge>
  ));
}

type TokensPageProps = {
  tokens: ApiToken[];
  csrfToken: string;
  newToken?: string;
  error?: string;
};

export const TokensPage: FC<TokensPageProps> = ({ tokens, csrfToken, newToken, error }) => (
  <div class="flex flex-col gap-6">
    <Card>
      <CardHeader>
        <CardTitle>API tokens</CardTitle>
        <CardDescription>
          Use a token with <code class="font-mono text-xs">Authorization: Bearer …</code>. Read-only
          tokens can list tasks; read-write tokens can also change them.
        </CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Check the form</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {newToken ? (
          <Alert>
            <AlertTitle>Copy this token now</AlertTitle>
            <AlertDescription>
              <span class="mt-2 flex flex-wrap items-center gap-2">
                <code id="new-token" class="break-all font-mono text-xs">
                  {newToken}
                </code>
                <button
                  type="button"
                  class="underline underline-offset-2"
                  data-copy="new-token"
                  data-copy-status="token-copy-status"
                  hidden
                >
                  Copy
                </button>
                <span id="token-copy-status" role="status" aria-live="polite" />
              </span>
              It is not shown again.
            </AlertDescription>
          </Alert>
        ) : null}
        <form method="post" action="/tokens" class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="csrf_token" value={csrfToken} />
          <div class="flex flex-1 flex-col gap-2">
            <Label for="name">Token name</Label>
            <Input id="name" name="name" placeholder="laptop" maxlength={50} required />
          </div>
          <div class="flex items-center gap-2 pb-1">
            <Checkbox id="write" name="write" value="1" />
            <Label for="write">Allow writes</Label>
          </div>
          <Button type="submit">Create token</Button>
        </form>
      </CardContent>
    </Card>
    <Card>
      <CardContent class="pt-6">
        {tokens.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Scopes</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {tokens.map((token) => (
                <TableRow>
                  <TableCell class="font-medium">
                    {token.name}
                    {token.revokedAt ? (
                      <Badge variant="destructive" class="ml-2">
                        revoked
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <span class="flex flex-wrap gap-1">{scopeBadges(token)}</span>
                  </TableCell>
                  <TableCell>{dateLabel(token.createdAt)}</TableCell>
                  <TableCell>{dateLabel(token.lastUsedAt)}</TableCell>
                  <TableCell class="text-right">
                    {token.revokedAt ? null : (
                      <form method="post" action={`/tokens/${token.id}/revoke`}>
                        <input type="hidden" name="csrf_token" value={csrfToken} />
                        <Button type="submit" variant="ghost" size="sm">
                          Revoke
                        </Button>
                      </form>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p class="py-8 text-center text-sm text-muted-foreground">
            No tokens yet. Create one above.
          </p>
        )}
      </CardContent>
    </Card>
  </div>
);
