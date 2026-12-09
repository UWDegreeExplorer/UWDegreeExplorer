import { useState } from "react";
import { useLocation } from "wouter";
import { requestPasswordReset, resetPassword } from "@workspace/api-client-react";
import { Loader2, KeyRound } from "lucide-react";
import { AuthPageLayout } from "@/features/identity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function ForgotPasswordPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState<"email" | "verify">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    try {
      await requestPasswordReset({ email });
      setStep("verify");
      toast({
        title: "Code sent",
        description: "If an account exists, you will receive a code shortly.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: err.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !newPassword) return;

    setIsLoading(true);
    try {
      await resetPassword({ email, code, newPassword });
      toast({
        title: "Success",
        description: "Your password has been reset. Redirecting to login...",
      });
      setTimeout(() => setLocation("/login"), 2000);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: err.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPageLayout
      back={{ label: "Back to Login", to: "/login" }}
      icon={
        <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
          <KeyRound className="w-6 h-6" />
        </div>
      }
      title="Reset Password"
      subtitle={step === "email" ? "Enter your email to receive a reset code" : "Enter the code and your new password"}
    >
      {step === "email" ? (
        <form onSubmit={handleSendCode} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Send Reset Code
          </Button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Verification Code</Label>
            <Input
              id="code"
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={6}
              className="text-center tracking-widest font-mono"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newPassword">New Password</Label>
            <Input
              id="newPassword"
              type="password"
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Reset Password
          </Button>
          <Button
            variant="link"
            className="w-full text-xs text-muted-foreground"
            onClick={() => setStep("email")}
            type="button"
          >
            Didn't get a code? Try again
          </Button>
        </form>
      )}
    </AuthPageLayout>
  );
}
