import { Brain, User, TrendingUp, AlertTriangle, CheckCircle, HelpCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  id: string;
  content: string;
  isBot: boolean;
  timestamp: Date;
  type?: 'analysis' | 'warning' | 'success' | 'question';
  video?: string;
  videoMetadata?: {
    filename: string;
    duration: number;
    fileSize: number;
    format: string;
  };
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

  // Custom renderer components for markdown
  const MarkdownComponents = {
    h1: ({ node, ...props }: any) => <h1 className="text-2xl font-bold mt-6 mb-4 flex items-center gap-2" {...props} />,
    h2: ({ node, ...props }: any) => <h2 className="text-xl font-bold mt-5 mb-3 flex items-center gap-2" {...props} />,
    h3: ({ node, ...props }: any) => <h3 className="text-lg font-bold mt-4 mb-2 flex items-center gap-2" {...props} />,
    p: ({ node, ...props }: any) => <p className="my-3 leading-relaxed" {...props} />,
    ul: ({ node, ...props }: any) => <ul className="list-disc pl-6 my-3 space-y-1" {...props} />,
    ol: ({ node, ...props }: any) => <ol className="list-decimal pl-6 my-3 space-y-1" {...props} />,
    li: ({ node, ...props }: any) => <li className="my-1" {...props} />,
    blockquote: ({ node, ...props }: any) => (
      <blockquote className="border-l-4 border-primary pl-4 my-4 py-1 text-muted-foreground italic" {...props} />
    ),
    code: ({ node, inline, ...props }: any) => (
      inline ? 
        <code className="bg-secondary/50 px-1.5 py-0.5 rounded text-sm font-mono" {...props} /> : 
        <pre className="bg-secondary/50 p-4 rounded-md my-4 overflow-x-auto">
          <code className="text-sm font-mono" {...props} />
        </pre>
    ),
    hr: () => <hr className="my-6 border-border" />,
    table: ({ node, ...props }: any) => (
      <div className="overflow-x-auto my-4">
        <table className="w-full border-collapse" {...props} />
      </div>
    ),
    th: ({ node, ...props }: any) => <th className="border border-border px-4 py-2 bg-secondary font-bold" {...props} />,
    td: ({ node, ...props }: any) => <td className="border border-border px-4 py-2" {...props} />,
  };

  if (message.isBot) {
    // Render bot message in a ChatGPT-like style without the box
    return (
      <div className="w-full my-6 animate-fade-in">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-primary/20">
              {getMessageIcon()}
            </div>
            <span className="font-medium text-foreground">CoachAI</span>
            <span className="text-xs text-muted-foreground ml-auto">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          {message.video && (
            <div className="rounded-lg overflow-hidden mb-4 ml-11">
              <video 
                src={message.video} 
                controls
                className="w-full max-w-md h-auto object-cover"
              />
              {message.videoMetadata && (
                <div className="mt-2 text-xs text-muted-foreground">
                  {message.videoMetadata.filename} • {Math.round(message.videoMetadata.duration)}s • {(message.videoMetadata.fileSize / 1024 / 1024).toFixed(1)}MB
                </div>
              )}
            </div>
          )}
          <div className="prose prose-invert max-w-none text-foreground text-base leading-relaxed ml-11">
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              components={MarkdownComponents}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    );
  }

  // User message as chat bubble
  return (
    <div className="flex gap-3 animate-fade-in flex-row-reverse">
      <div className="flex-shrink-0">
        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-secondary">
          <User className="h-5 w-5" />
        </div>
      </div>
      <Card className="max-w-[80%] p-4 bg-primary/10 border-primary/20 ml-auto">
        <div className="space-y-2">
          {message.video && (
            <div className="rounded-lg overflow-hidden border border-border">
              <video 
                src={message.video} 
                controls
                className="w-full max-w-sm h-auto object-cover"
              />
              {message.videoMetadata && (
                <div className="mt-2 text-xs text-muted-foreground">
                  {message.videoMetadata.filename} • {Math.round(message.videoMetadata.duration)}s
                </div>
              )}
            </div>
          )}
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>You</span>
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