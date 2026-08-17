import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WhatsAppButtonProps {
  phoneNumber: string;
  message?: string;
  variant?: "default" | "outline" | "ghost" | "secondary" | "destructive";
  size?: "default" | "sm" | "lg";
  className?: string;
}

export function WhatsAppButton({
  phoneNumber,
  message = "Hello, I need help with Confucius Institute at the University of Nairobi events.",
  variant = "default",
  size = "default",
  className = "",
}: WhatsAppButtonProps) {
  // Format phone number to WhatsApp format (remove spaces and special characters)
  const cleanedPhone = phoneNumber.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`;

  return (
    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
      <Button variant={variant} size={size} className={className}>
        <MessageCircle className="mr-2 h-4 w-4" />
        Chat on WhatsApp
      </Button>
    </a>
  );
}
