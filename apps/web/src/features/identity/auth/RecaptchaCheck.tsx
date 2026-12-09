import ReCAPTCHA from "react-google-recaptcha";

export const RECAPTCHA_SITE_KEY = "6Lcghc0sAAAAALWZH-ysPzYkOdnftidO-cn2_H4Q";

export function RecaptchaCheck({ onChange }: { onChange: (token: string | null) => void }) {
  return (
    <div className="flex justify-center py-2">
      <ReCAPTCHA sitekey={RECAPTCHA_SITE_KEY} onChange={onChange} />
    </div>
  );
}
