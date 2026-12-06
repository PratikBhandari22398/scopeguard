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

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone="beige" className="w-fit">
          Auth Scaffold · Not Connected
        </Badge>
        <CardTitle className="mt-2 text-xl">Create Workspace Account</CardTitle>
        <CardDescription>
          Account registration with Supabase Auth and organization onboarding is scheduled
          for Phase 2.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5">
        <form action="/dashboard" method="GET" className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">Full name</Label>
            <Input id="reg-name" name="fullName" autoComplete="name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Work email</Label>
            <Input id="reg-email" name="email" type="email" autoComplete="email" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password</Label>
            <Input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
            />
          </div>
          <Button type="submit" className="w-full">
            Open Demo Workspace
          </Button>
          <p className="text-center text-xs text-muted">
            Already have access?{' '}
            <Link
              href="/login"
              className="font-medium text-charcoal underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
