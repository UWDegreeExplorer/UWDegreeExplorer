/**
 * "Continue with Google" for the sign-in and registration pages. A first
 * Google sign-in asks the user to set a backup password before the account
 * is created.
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { GoogleLogin } from "@react-oauth/google";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { getGetCurrentUserQueryKey, useGoogleLogin as useBackendGoogleLogin } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const setPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24">
      <path
        fill="currentColor"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="currentColor"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="currentColor"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="currentColor"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 12-4.53z"
      />
    </svg>
  );
}

export function GoogleSignIn({ failureTitle, className = "" }: { failureTitle: string; className?: string }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const googleMutation = useBackendGoogleLogin();
  const [askPassword, setAskPassword] = useState(false);
  const form = useForm<z.infer<typeof setPasswordSchema>>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const signedIn = (user: any) => {
    queryClient.setQueryData(getGetCurrentUserQueryKey(), { user });
    toast({ title: "Welcome!", description: `Logged in as ${user.displayName}` });
    setLocation("/");
  };

  // Google hands us an ID token (`credential`); the server checks that it
  // was issued to this app before trusting the email in it.
  const onCredential = (credential: string) => {
    googleMutation.mutate(
      { data: { credential } },
      {
        onSuccess: (data: any) => (data.needsPassword ? setAskPassword(true) : signedIn(data)),
        onError: (error: any) => {
          toast({
            variant: "destructive",
            title: failureTitle,
            description: error.message || "Backend authentication failed.",
          });
        },
      },
    );
  };

  const closeDialog = () => {
    setAskPassword(false);
    form.reset();
  };

  const onSetPassword = (values: z.infer<typeof setPasswordSchema>) => {
    // The server kept the verified Google profile from the first request.
    googleMutation.mutate(
      { data: { password: values.password } },
      {
        onSuccess: (data: any) => {
          closeDialog();
          signedIn(data);
        },
        onError: (error: any) => {
          toast({ variant: "destructive", title: "Registration Failed", description: error.message });
        },
      },
    );
  };

  return (
    <>
      {import.meta.env.VITE_GOOGLE_CLIENT_ID ? (
        <div className={`flex w-full justify-center ${className}`}>
          <GoogleLogin
            text="continue_with"
            theme="outline"
            width="320"
            onSuccess={({ credential }) =>
              credential
                ? onCredential(credential)
                : toast({ variant: "destructive", title: failureTitle, description: "Google returned no credential." })
            }
            onError={() =>
              toast({ variant: "destructive", title: "Login Failed", description: "Google login cancelled." })
            }
          />
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className={`w-full gap-2 ${className}`}
          onClick={() =>
            toast({
              variant: "destructive",
              title: "Google Login Unavailable",
              description: "Google OAuth is not configured on this server.",
            })
          }
        >
          <GoogleIcon />
          Continue with Google
        </Button>
      )}

      <Dialog open={askPassword} onOpenChange={(open) => (open ? setAskPassword(true) : closeDialog())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Registration</DialogTitle>
            <DialogDescription>
              Since this is your first time logging in with Google, please set a password for your account. This will
              serve as a backup login method.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSetPassword)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="Create a password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="Confirm your password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={googleMutation.isPending}>
                {googleMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Finish Registration
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
