'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createClient } from '@/utils/supabase/client';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    setError(null);
    const { error: authError, data: authData } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
    });

    if (authError) {
      setError(authError.message);
      setIsLoading(false);
    } else {
      // If email confirmation isn't strictly required in DB, redirect
      if (authData.session) {
        router.push('/');
        router.refresh();
      } else {
        setSuccess('Registration successful! Please confirm your email address.');
        setIsLoading(false);
      }
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto shadow-2xl border-accent/20">
      <CardHeader className="space-y-1 text-center pb-6">
        <CardTitle className="text-2xl font-bold tracking-tight">Create an account</CardTitle>
        <p className="text-sm text-muted-foreground">Start cataloging your trading history completely secure.</p>
      </CardHeader>
      <CardContent>
        {success ? (
           <div className="text-sm text-success font-medium p-4 bg-success/10 rounded-md border border-success/20 text-center">{success}</div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input 
              label="Email Address" 
              type="email" 
              {...register('email')} 
              error={errors.email?.message} 
              placeholder="trader@example.com"
            />
            <Input 
              label="Secure Password" 
              type="password" 
              {...register('password')} 
              error={errors.password?.message} 
              placeholder="••••••••"
            />
            <Input 
              label="Confirm Password" 
              type="password" 
              {...register('confirmPassword')} 
              error={errors.confirmPassword?.message} 
              placeholder="••••••••"
            />
            {error && <div className="text-sm text-danger font-medium p-3 bg-danger/10 rounded-md border border-danger/20">{error}</div>}
            <Button type="submit" className="w-full hover:shadow-[0_0_15px_rgba(0,180,216,0.3)] transition-all" disabled={isLoading}>
              {isLoading ? 'Creating Account...' : 'Sign Up'}
            </Button>
          </form>
        )}
      </CardContent>
      <CardFooter className="flex flex-col space-y-4 pt-4 border-t border-border/40 mt-6">
        <div className="text-sm text-center text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="text-accent hover:underline font-medium">
            Log in
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
