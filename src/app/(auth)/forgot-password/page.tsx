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

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone="beige" className="w-fit">
          Auth Scaffold · Not Connected
        </Badge>
        <CardTitle className="mt-2 text-xl">Reset password</CardTitle>
        <CardDescription>
          Password recovery emails will be dispatched through Supabase Auth once
          configured in Phase 2.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5">
        <form action="/login" method="GET" className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-email">Work email</Label>
            <Input id="reset-email" name="email" type="email" autoComplete="email" />
          </div>
          <Button type="submit" variant="secondary" className="w-full">
            Return to Sign In
          </Button>
          <p className="text-center text-xs text-muted">
            <Link href="/dashboard" className="underline-offset-4 hover:underline">
              Explore demo dashboard instead
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
