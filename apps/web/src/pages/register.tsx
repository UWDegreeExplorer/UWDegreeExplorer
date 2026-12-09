import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { completeRegistration, getGetCurrentUserQueryKey, requestRegistrationCode } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { AuthPageLayout, GoogleSignIn, OrDivider, RecaptchaCheck, TextField } from "@/features/identity";

const registerSchema = z
  .object({
    username: z.string().min(3, "Username must be at least 3 characters").max(30, "Username must be at most 30 characters"),
    displayName: z.string().min(1, "Display name is required").max(60, "Display name must be at most 60 characters"),
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters").max(200, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function Register() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [step, setStep] = useState<"details" | "verify">("details");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", displayName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    if (!recaptchaToken) {
      toast({
        variant: "destructive",
        title: "Security Check Required",
        description: "Please complete the reCAPTCHA verification.",
      });
      return;
    }
    const { confirmPassword: _confirm, ...apiValues } = values;
    setIsVerifying(true);
    try {
      await requestRegistrationCode({ ...apiValues, recaptchaToken });
      setStep("verify");
      toast({ title: "Code sent", description: "Please check your email for the verification code." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message || "Failed to send verification code." });
    } finally {
      setIsVerifying(false);
    }
  };

  const onVerify = async () => {
    if (verificationCode.length !== 6) {
      toast({ variant: "destructive", title: "Invalid code", description: "Please enter a 6-digit code." });
      return;
    }
    setIsVerifying(true);
    try {
      await completeRegistration({ email: form.getValues().email, code: verificationCode });
      queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
      toast({ title: "Registration successful", description: "Welcome to UW Degree Explorer!" });
      setLocation("/");
    } catch (error: any) {
      toast({ variant: "destructive", title: "Verification failed", description: error.message || "Invalid or expired code." });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <AuthPageLayout
      title="Join UW Degree Explorer"
      subtitle="Create an account to verify your identity"
      footer={
        <>
          <span className="text-muted-foreground">Already have an account? </span>
          <button onClick={() => setLocation("/login")} className="text-primary font-medium hover:underline">
            Sign in
          </button>
        </>
      }
    >
      {step === "details" ? (
        <>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <TextField control={form.control} name="username" label="Username" placeholder="e.g. jsmith24" />
              <TextField control={form.control} name="displayName" label="Display Name" placeholder="e.g. John Smith" />
              <TextField control={form.control} name="email" label="Email Address" type="email" placeholder="e.g. john@university.edu" />
              <TextField control={form.control} name="password" label="Password" type="password" placeholder="Create a password" />
              <TextField control={form.control} name="confirmPassword" label="Confirm Password" type="password" placeholder="Confirm your password" />
              <RecaptchaCheck onChange={setRecaptchaToken} />
              <Button type="submit" className="w-full mt-2" disabled={isVerifying || !recaptchaToken}>
                {isVerifying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Send Verification Code
              </Button>
            </form>
          </Form>
          <OrDivider />
          <GoogleSignIn failureTitle="Registration Failed" className="mt-6" />
        </>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Verification Code</Label>
            <p className="text-xs text-muted-foreground">
              Sent to <strong>{form.getValues().email}</strong>. Expires in 5 minutes.
            </p>
            <Input
              placeholder="Enter 6-digit code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              maxLength={6}
              className="text-center text-lg tracking-widest font-mono"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setStep("details")} disabled={isVerifying}>
              Back
            </Button>
            <Button className="flex-2 grow" onClick={onVerify} disabled={isVerifying}>
              {isVerifying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Confirm & Register
            </Button>
          </div>
        </div>
      )}
    </AuthPageLayout>
  );
}
