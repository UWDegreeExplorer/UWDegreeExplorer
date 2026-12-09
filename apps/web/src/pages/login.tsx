import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { getGetCurrentUserQueryKey, useLoginUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { AuthPageLayout, GoogleSignIn, OrDivider, RecaptchaCheck, SiteLogo, TextField } from "@/features/identity";

const loginSchema = z.object({
  identifier: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const loginMutation = useLoginUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    if (!recaptchaToken) {
      toast({
        variant: "destructive",
        title: "Security Check Required",
        description: "Please complete the reCAPTCHA verification.",
      });
      return;
    }
    loginMutation.mutate(
      { data: { ...values, recaptchaToken } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
          setLocation("/");
        },
        onError: (error: any) => {
          toast({
            variant: "destructive",
            title: "Login failed",
            description: error.message || "Please check your credentials and try again.",
          });
        },
      },
    );
  };

  return (
    <AuthPageLayout
      icon={<SiteLogo />}
      title="Welcome back"
      subtitle="Sign in to your UW Degree Explorer account"
      footer={
        <>
          <span className="text-muted-foreground">Don't have an account? </span>
          <button onClick={() => setLocation("/register")} className="text-primary font-medium hover:underline">
            Register now
          </button>
        </>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <TextField control={form.control} name="identifier" label="Username or Email" placeholder="Enter your username or email" />
          <TextField
            control={form.control}
            name="password"
            label="Password"
            type="password"
            placeholder="Enter your password"
            below={
              <div className="flex justify-end">
                <Button
                  variant="link"
                  size="sm"
                  className="px-0 h-auto text-xs text-muted-foreground"
                  onClick={() => setLocation("/forgot-password")}
                  type="button"
                >
                  Forgot password?
                </Button>
              </div>
            }
          />
          <RecaptchaCheck onChange={setRecaptchaToken} />
          <Button type="submit" className="w-full" disabled={loginMutation.isPending || !recaptchaToken}>
            {loginMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Sign in
          </Button>
        </form>
      </Form>

      <GoogleSignIn failureTitle="Login Failed" className="mt-4" />
      <OrDivider />

      <div className="mt-6 space-y-3">
        <Button variant="ghost" className="w-full text-xs text-muted-foreground hover:text-foreground" onClick={() => setLocation("/")}>
          Continue as anonymous
        </Button>
        <p className="text-center mt-3 text-xs text-muted-foreground">
          You can only browse as a guest, but signing in unlocks bookmarks, direct messaging, commenting and replying.
        </p>
      </div>
    </AuthPageLayout>
  );
}
