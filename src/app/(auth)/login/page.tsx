import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function LoginPage() {
  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="beige">Auth Scaffold · Not Connected</Badge>
        </div>
        <CardTitle className="mt-2 text-xl">Sign in to ScopeGuard</CardTitle>
        <CardDescription>
          Supabase Auth integration is prepared in{' '}
          <code className="font-mono text-xs">src/lib/supabase/</code> and activates in
          Phase 2.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5">
        <form action="/dashboard" method="GET" className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Work email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-muted underline-offset-4 hover:text-charcoal hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
            />
          </div>
          <Button type="submit" className="w-full">
            Continue to Demo Workspace
          </Button>
          <p className="text-center text-xs text-muted">
            Need an account?{' '}
            <Link
              href="/register"
              className="font-medium text-charcoal underline-offset-4 hover:underline"
            >
              Register scaffold
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
