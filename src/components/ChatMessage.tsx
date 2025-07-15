import { Brain, User, TrendingUp, AlertTriangle, CheckCircle, HelpCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface Message {
  id: string;
  content: string;
  isBot: boolean;
  timestamp: Date;
  type?: 'analysis' | 'warning' | 'success' | 'question';
  image?: string;
}

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const getMessageIcon = () => {
    if (!message.isBot) return <User className="h-5 w-5" />;
    
    switch (message.type) {
      case 'analysis':
        return <TrendingUp className="h-5 w-5 text-primary" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-success" />;
      case 'question':
        return <HelpCircle className="h-5 w-5 text-primary" />;
      default:
        return <Brain className="h-5 w-5 text-primary" />;
    }
  };

  const getMessageStyles = () => {
    if (message.isBot) {
      switch (message.type) {
        case 'warning':
          return 'bg-yellow-500/10 border-yellow-500/20';
        case 'success':
          return 'bg-success/10 border-success/20';
        case 'analysis':
          return 'bg-primary/10 border-primary/20';
        default:
          return 'bg-secondary border-border';
      }
    }
    return 'bg-primary/10 border-primary/20 ml-auto';
  };

  return (
    <div className={`flex gap-3 animate-fade-in ${message.isBot ? '' : 'flex-row-reverse'}`}>
      <div className="flex-shrink-0">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          message.isBot ? 'bg-primary/20' : 'bg-secondary'
        }`}>
          {getMessageIcon()}
        </div>
      </div>
      
      <Card className={`max-w-[80%] p-4 ${getMessageStyles()}`}>
        <div className="space-y-2">
          {message.image && (
            <div className="rounded-lg overflow-hidden border border-border">
              <img 
                src={message.image} 
                alt="Uploaded content" 
                className="w-full max-w-sm h-auto object-cover"
              />
            </div>
          )}
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{message.isBot ? 'CoachAI' : 'You'}</span>
            <span>•</span>
            <span>{message.timestamp.toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}