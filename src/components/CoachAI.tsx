import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Brain, Send, TrendingUp, AlertTriangle, CheckCircle, Paperclip, Image, X } from 'lucide-react';
import { ChatMessage } from './ChatMessage';
import { TypingIndicator } from './TypingIndicator';

interface Message {
  id: string;
  content: string;
  isBot: boolean;
  timestamp: Date;
  type?: 'analysis' | 'warning' | 'success' | 'question';
  image?: string;
}

interface TradeData {
  challengeModel: 'A' | 'B' | null;
  accountSize: number | null;
  trades: string[];
}

type ConversationStep = 
  | 'greeting' 
  | 'challenge-model' 
  | 'account-size' 
  | 'trade-collection' 
  | 'confirmation' 
  | 'analysis' 
  | 'complete';

export function CoachAI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [step, setStep] = useState<ConversationStep>('greeting');
  const [tradeData, setTradeData] = useState<TradeData>({
    challengeModel: null,
    accountSize: null,
    trades: []
  });
  
  // Image upload states
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ file: File; data: string } | null>(null);
  const [imageText, setImageText] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Start with greeting
    if (step === 'greeting') {
      setTimeout(() => {
        addBotMessage(
          "Hello! I'm CoachAI, your personal trading performance analyst. I'm here to help you review your My FundedFirm trades, check for any rule violations, and find ways we can improve your strategy together. Are you ready to get started?",
          'question'
        );
      }, 1000);
    }
  }, []);

  const addBotMessage = (content: string, type: Message['type'] = undefined) => {
    setIsTyping(true);
    setTimeout(() => {
      const newMessage: Message = {
        id: Date.now().toString(),
        content,
        isBot: true,
        timestamp: new Date(),
        type
      };
      setMessages(prev => [...prev, newMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const sendToWebhook = async (content: string, image?: string) => {
    try {
      const payload = {
        message: content,
        image: image || null,
        timestamp: new Date().toISOString(),
        type: 'user_message'
      };
      
      await fetch('http://localhost:5678/webhook-test/b6e0036e-25b8-4395-8a64-b3aa72f1c2bb', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      console.error('Failed to send to webhook:', error);
    }
  };

  const addUserMessage = (content: string, image?: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      content,
      isBot: false,
      timestamp: new Date(),
      image
    };
    setMessages(prev => [...prev, newMessage]);
    
    // Send to webhook
    sendToWebhook(content, image);
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const imageData = e.target?.result as string;
      setSelectedImage({ file, data: imageData });
      setShowImageDialog(true);
    };
    reader.readAsDataURL(file);
  };

  const triggerImageUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        handleImageUpload(file);
      }
    };
    input.click();
  };

  const handleSendImageWithText = () => {
    if (!selectedImage) return;
    
    const messageText = imageText.trim() || `Uploaded image: ${selectedImage.file.name}`;
    addUserMessage(messageText, selectedImage.data);
    addBotMessage("I can see your image! This looks like a trading chart/screenshot. Feel free to continue with our conversation or ask me any questions about what I see.", 'analysis');
    
    // Reset states
    setShowImageDialog(false);
    setSelectedImage(null);
    setImageText('');
  };

  const handleCancelImageUpload = () => {
    setShowImageDialog(false);
    setSelectedImage(null);
    setImageText('');
  };

  const handleSendMessage = () => {
    if (!currentInput.trim()) return;

    addUserMessage(currentInput);
    processUserInput(currentInput.toLowerCase().trim());
    setCurrentInput('');
  };

  const processUserInput = (input: string) => {
    switch (step) {
      case 'greeting':
        if (input.includes('yes') || input.includes('ready') || input.includes('start')) {
          setStep('challenge-model');
          addBotMessage(
            "Great! First, could you tell me which challenge model you're on? Is it Model A with the 5% daily drawdown, or Model B, which has the stricter 3% daily drawdown?",
            'question'
          );
        } else {
          addBotMessage(
            "No worries! Take your time. When you're ready to analyze your trading performance, just let me know!",
            'question'
          );
        }
        break;

      case 'challenge-model':
        if (input.includes('model a') || input.includes('a')) {
          setTradeData(prev => ({ ...prev, challengeModel: 'A' }));
          setStep('account-size');
          addBotMessage("Perfect, Model A it is. And what was the initial balance of your account? For example: $5,000, $25,000, $100,000, etc.", 'question');
        } else if (input.includes('model b') || input.includes('b')) {
          setTradeData(prev => ({ ...prev, challengeModel: 'B' }));
          setStep('account-size');
          addBotMessage("Got it, Model B with the stricter 3% daily drawdown. And what was the initial balance of your account? For example: $5,000, $25,000, $100,000, etc.", 'question');
        } else {
          addBotMessage("I need to know if you're on Model A (5% daily drawdown) or Model B (3% daily drawdown). Which one is it?", 'question');
        }
        break;

      case 'account-size':
        const sizeMatch = input.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/);
        if (sizeMatch) {
          const size = parseFloat(sizeMatch[1].replace(/,/g, ''));
          setTradeData(prev => ({ ...prev, accountSize: size }));
          setStep('trade-collection');
          addBotMessage(
            `Got it, a $${size.toLocaleString()} account. Now for the important part—your trades. Please list them out for me. You can just type them one by one or paste a list if you have one ready. A simple format like "BUY EURUSD, +$250" or "SELL XAUUSD, -$120" works perfectly. Just let me know when you're done by typing 'done'.`,
            'question'
          );
        } else {
          addBotMessage("I need the account balance as a number. For example: $25000 or 25,000. What's your account size?", 'question');
        }
        break;

      case 'trade-collection':
        if (input === 'done') {
          if (tradeData.trades.length === 0) {
            addBotMessage("I don't see any trades yet. Please add at least one trade before we proceed.", 'question');
          } else {
            setStep('confirmation');
            addBotMessage(
              `Alright, I have everything. Just to confirm: we're looking at a $${tradeData.accountSize?.toLocaleString()} Model ${tradeData.challengeModel} account, and I have ${tradeData.trades.length} trades to analyze. Is that all correct?`,
              'question'
            );
          }
        } else {
          // Add trade to list
          setTradeData(prev => ({ ...prev, trades: [...prev.trades, currentInput] }));
          addBotMessage("Got that one! Continue adding trades or type 'done' when finished.");
        }
        break;

      case 'confirmation':
        if (input.includes('yes') || input.includes('correct') || input.includes('right')) {
          setStep('analysis');
          addBotMessage("Excellent. Please give me a moment to run the numbers and review your performance against the rules...");
          
          // Simulate analysis
          setTimeout(() => {
            performAnalysis();
          }, 3000);
        } else {
          addBotMessage("Let's start over with the correct information. Which challenge model are you on - A or B?", 'question');
          setStep('challenge-model');
          setTradeData({ challengeModel: null, accountSize: null, trades: [] });
        }
        break;

      case 'analysis':
        addBotMessage("Do you have any questions about this analysis? I'm here to help clarify anything!", 'question');
        setStep('complete');
        break;

      case 'complete':
        addBotMessage("You're on the right track! Awareness is the first step to improvement, and you've taken that step today. Stay disciplined, trust your plan, and feel free to start a new analysis anytime. I'm here to help.", 'success');
        break;
    }
  };

  const performAnalysis = () => {
    const { challengeModel, accountSize, trades } = tradeData;
    const dailyLimit = challengeModel === 'A' ? 5 : 3;
    const maxDailyLoss = (accountSize! * dailyLimit) / 100;

    // Simulate analysis results
    setTimeout(() => {
      addBotMessage(
        `Okay, I've finished the analysis. The main takeaway is that you are managing your overall risk well, but we need to keep a close eye on the daily drawdown limit of ${dailyLimit}% (${maxDailyLoss.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}).`,
        'analysis'
      );
    }, 1000);

    setTimeout(() => {
      addBotMessage(
        "I noticed a pattern in your trading: you had several winning trades followed by a larger losing trade. This is very common and often happens when we get overconfident after wins.",
        'warning'
      );
    }, 3000);

    setTimeout(() => {
      addBotMessage(
        "Based on this analysis, I suggest focusing on two things: 1. Set a hard maximum loss of 1% per trade, and 2. After any three consecutive winning trades, take a five-minute break to review your plan. How does that sound?",
        'success'
      );
    }, 5000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b border-border bg-card p-4">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <div className="relative">
            <Brain className="h-8 w-8 text-primary animate-pulse-glow" />
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-md animate-pulse-glow" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">CoachAI</h1>
            <p className="text-sm text-muted-foreground">Trading Performance Analyst</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
              Online
            </div>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-4xl mx-auto space-y-4">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-border bg-card p-4">
        <div className="max-w-4xl mx-auto flex gap-3">
          <Button
            onClick={triggerImageUpload}
            variant="outline"
            size="icon"
            className="border-border hover:bg-secondary/80"
            disabled={isTyping}
          >
            <Image className="h-4 w-4" />
          </Button>
          <Input
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your response..."
            className="flex-1 bg-background border-border focus:ring-primary"
            disabled={isTyping}
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!currentInput.trim() || isTyping}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Image Upload Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>Add Image with Text</DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCancelImageUpload}
                className="h-6 w-6"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          
          {selectedImage && (
            <div className="space-y-4">
              {/* Image Preview */}
              <div className="rounded-lg overflow-hidden border border-border">
                <img 
                  src={selectedImage.data} 
                  alt="Preview" 
                  className="w-full h-48 object-cover"
                />
              </div>
              
              {/* Text Input */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Add a message (optional)
                </label>
                <Textarea
                  value={imageText}
                  onChange={(e) => setImageText(e.target.value)}
                  placeholder="Describe your image or ask a question..."
                  className="min-h-[80px] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      handleSendImageWithText();
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Press Cmd/Ctrl + Enter to send
                </p>
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={handleCancelImageUpload}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSendImageWithText}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}