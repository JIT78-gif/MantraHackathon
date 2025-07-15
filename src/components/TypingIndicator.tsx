import { Brain } from 'lucide-react';
import { Card } from '@/components/ui/card';

export function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="flex-shrink-0">
        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-primary/20">
          <Brain className="h-5 w-5 text-primary animate-pulse" />
        </div>
      </div>
      
      <Card className="p-4 bg-secondary border-border">
        <div className="flex items-center gap-1">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
          <span className="text-sm text-muted-foreground ml-2">CoachAI is thinking...</span>
        </div>
      </Card>
    </div>
  );
}