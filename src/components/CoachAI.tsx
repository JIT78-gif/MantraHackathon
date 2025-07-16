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
        addBotMessage(`# 👋 Welcome to CoachAI Trading Mentor

## 🤖 Your Personal Trading Analyst

Hello! I'm CoachAI, your personal trading performance analyst. I'm here to help you:

- **Review** your My FundedFirm trades
- **Identify** any potential rule violations
- **Improve** your trading strategy and performance

> **Getting Started:** I'll guide you through a simple process to analyze your trading performance and provide actionable insights.

Are you ready to get started?`,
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
      
      // Create an AbortController to handle timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      try {
        const response = await fetch('http://localhost:5678/webhook-test/b6e0036e-25b8-4395-8a64-b3aa72f1c2bb', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        
        clearTimeout(timeoutId); // Clear the timeout if the request completes
        
        if (response.ok) {
          const responseData = await response.json();
          console.log('Webhook response received:', responseData);
          return responseData;
        } else {
          console.error('Webhook response error:', response.status, response.statusText);
          return null;
        }
      } catch (fetchError) {
        clearTimeout(timeoutId); // Clear the timeout if there's an error
        if (fetchError.name === 'AbortError') {
          console.error('Webhook request timed out after 5 seconds');
        } else {
          throw fetchError; // Re-throw other errors to be caught by the outer catch
        }
        return null;
      }
    } catch (error) {
      console.error('Failed to send to webhook:', error);
      return null;
    }
  };

  const addUserMessage = async (content: string, image?: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      content,
      isBot: false,
      timestamp: new Date(),
      image
    };
    setMessages(prev => [...prev, newMessage]);
    
    // Send to webhook and wait for response with a timeout
    try {
      setIsTyping(true); // Show typing indicator while waiting for webhook response
      
      // Create a promise that resolves after a timeout
      const timeoutPromise = new Promise<null>((resolve) => {
        setTimeout(() => {
          console.log('Webhook response timeout safety triggered');
          resolve(null);
        }, 6000); // 6 seconds (slightly longer than the fetch timeout)
      });
      
      // Race between the webhook response and the timeout
      const webhookResponse = await Promise.race([
        sendToWebhook(content, image),
        timeoutPromise
      ]);
      
      // If we received a valid response from the webhook, we can use it
      if (webhookResponse) {
        console.log('Processing webhook response in the application');
        // Here you can handle the webhook response data
        // For example, you could add a bot message with the response content
        if (webhookResponse.response) {
          const botMessage: Message = {
            id: Date.now().toString(),
            content: webhookResponse.response,
            isBot: true,
            timestamp: new Date(),
            type: 'analysis'
          };
          setMessages(prev => [...prev, botMessage]);
          return true; // Indicate that we received and processed a webhook response
        }
      }
      return false; // Indicate that we did not receive a valid webhook response
    } catch (error) {
      console.error('Error handling webhook response:', error);
      return false; // Indicate error in webhook handling
    } finally {
      setIsTyping(false);
    }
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

  const handleSendImageWithText = async () => {
    if (!selectedImage) return;
    
    const messageText = imageText.trim() || `Uploaded image: ${selectedImage.file.name}`;
    
    // Reset states immediately for better UX
    setShowImageDialog(false);
    const imageData = selectedImage.data;
    setSelectedImage(null);
    setImageText('');
    
    // Wait for the webhook response
    const webhookResponseReceived = await addUserMessage(messageText, imageData);
    
    // Only add our standard bot message if we didn't get a webhook response
    // This allows the webhook response to potentially replace our standard bot response
    if (!webhookResponseReceived) {
      addBotMessage("I can see your image! This looks like a trading chart/screenshot. Feel free to continue with our conversation or ask me any questions about what I see.", 'analysis');
    } else {
      console.log('Using webhook response for image instead of standard message');
    }
  };

  const handleCancelImageUpload = () => {
    setShowImageDialog(false);
    setSelectedImage(null);
    setImageText('');
  };

  const handleSendMessage = async () => {
    if (!currentInput.trim()) return;

    const userInput = currentInput;
    setCurrentInput(''); // Clear input immediately for better UX
    
    // Wait for the webhook response before processing the user input
    const webhookResponseReceived = await addUserMessage(userInput);
    
    // Only process the user input through our normal flow if we didn't get a webhook response
    // This allows the webhook response to potentially replace our standard bot response
    if (!webhookResponseReceived) {
      addBotMessage("⚠️ Sorry, I'm having trouble connecting to the analysis server. Please try again later or check your connection.", 'warning');
      // Optionally: processUserInput(userInput.toLowerCase().trim());
    } else {
      console.log('Using webhook response instead of standard flow');
    }
  };

  const processUserInput = (input: string) => {
    switch (step) {
      case 'greeting':
        if (input.includes('yes') || input.includes('ready') || input.includes('start')) {
          setStep('challenge-model');
          addBotMessage(`## 📋 Challenge Model Selection

Great! Let's get started with your analysis.

### Please select your challenge model:

- **Model A:** 5% daily drawdown limit (more flexible)
- **Model B:** 3% daily drawdown limit (more strict)

> **Note:** The model type affects how we evaluate your trading performance and risk management.

Which model are you currently trading on?`,
            'question'
          );
        } else {
          addBotMessage(`## 🕒 No Rush

No worries! Take your time. 

> When you're ready to analyze your trading performance, just let me know by saying 'ready' or 'start'.

I'll be here whenever you want to begin your trading analysis.`,
            'question'
          );
        }
        break;

      case 'challenge-model':
        if (input.includes('model a') || input.includes('a')) {
          setTradeData(prev => ({ ...prev, challengeModel: 'A' }));
          setStep('account-size');
          addBotMessage(`## 💰 Account Size Information

**Perfect, Model A selected!** 

Now I need to know your initial account balance to calculate appropriate risk levels.

### Common Account Sizes:
- $5,000
- $25,000
- $100,000
- $200,000

What was the initial balance of your trading account?`, 'question');
        } else if (input.includes('model b') || input.includes('b')) {
          setTradeData(prev => ({ ...prev, challengeModel: 'B' }));
          setStep('account-size');
          addBotMessage(`## 💰 Account Size Information

**Got it, Model B with the stricter 3% daily drawdown selected!**

Now I need to know your initial account balance to calculate appropriate risk levels.

### Common Account Sizes:
- $5,000
- $25,000
- $100,000
- $200,000

What was the initial balance of your trading account?`, 'question');
        } else {
          addBotMessage(`## ❓ Model Clarification Needed

I need to know which challenge model you're trading on:

- **Model A:** 5% daily drawdown limit
- **Model B:** 3% daily drawdown limit

Please specify either Model A or Model B.`, 'question');
        }
        break;

      case 'account-size':
        const sizeMatch = input.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/);        
        if (sizeMatch) {
          const size = parseFloat(sizeMatch[1].replace(/,/g, ''));
          setTradeData(prev => ({ ...prev, accountSize: size }));
          setStep('trade-collection');
          addBotMessage(
            `## 📊 Trade Collection

**Great! $${size.toLocaleString()} account confirmed.**

Now for the important part—your trades. 

### How to Enter Your Trades:
- Enter one trade at a time or paste a list
- Use a simple format like: \`BUY EURUSD, +$250\` or \`SELL XAUUSD, -$120\`
- Include the instrument, direction, and profit/loss

> **Tip:** When you've finished entering all your trades, type 'done' to proceed with the analysis.

Please start listing your trades now:`,
            'question'
          );
        } else {
          addBotMessage(`## ❓ Account Size Clarification

I need your account balance as a specific number.

### Examples of Valid Formats:
- $25000
- 25,000
- 25000

What's your exact account size?`, 'question');
        }
        break;

      case 'trade-collection':
        if (input === 'done') {
          if (tradeData.trades.length === 0) {
            addBotMessage(`## ⚠️ No Trades Detected

I don't see any trades in your list yet. 

> **Action Required:** Please add at least one trade before we proceed with the analysis.

You can enter trades in this format: \`BUY EURUSD, +$250\` or \`SELL XAUUSD, -$120\``, 'question');
          } else {
            setStep('confirmation');
            addBotMessage(
              `## ✅ Information Summary

### Your Trading Account Details:
- **Account Type:** Model ${tradeData.challengeModel}
- **Account Size:** $${tradeData.accountSize?.toLocaleString()}
- **Trades Collected:** ${tradeData.trades.length}

> **Confirmation Required:** Is all this information correct before I proceed with the analysis?`,
              'question'
            );
          }
        } else {
          // Add trade to list
          setTradeData(prev => ({ ...prev, trades: [...prev.trades, currentInput] }));
          addBotMessage(`✅ **Trade recorded!** Continue adding trades or type 'done' when you've finished.`);
        }
        break;

      case 'confirmation':
        if (input.includes('yes') || input.includes('correct') || input.includes('right')) {
          setStep('analysis');
          addBotMessage(`## 🔄 Analysis in Progress

**Excellent!** I'm now processing your trading data.

> Please give me a moment to run the numbers and review your performance against the challenge rules...

*Analyzing trade patterns, risk management, and rule compliance...*`);
          
          // Simulate analysis
          setTimeout(() => {
            performAnalysis();
          }, 3000);
        } else {
          addBotMessage(`## 🔄 Starting Over

**No problem!** Let's restart with the correct information.

### Let's begin again:

Which challenge model are you trading on - Model A or Model B?`, 'question');
          setStep('challenge-model');
          setTradeData({ challengeModel: null, accountSize: null, trades: [] });
        }
        break;

      case 'analysis':
        addBotMessage(`## ❓ Follow-up Questions

**Thank you for reviewing the analysis!**

Do you have any specific questions about:
- The identified patterns in your trading?
- The recommended risk management adjustments?
- How to implement the suggested changes?

> I'm here to help clarify anything about the analysis or recommendations.`, 'question');
        setStep('complete');
        break;

      case 'complete':
        addBotMessage(`# 🌟 Final Thoughts

## 📈 Your Trading Journey

**You're on the right track!** Awareness is the first step to improvement, and you've taken that important step today.

### Remember These Key Principles:
- **Stay disciplined** with your trading plan
- **Trust your strategy** but remain adaptable
- **Track your progress** against the recommendations

> **Success comes from consistency and continuous improvement.**

Feel free to start a new analysis anytime. I'm here to support your trading success!`, 'success');
        break;
    }
  };

  const performAnalysis = () => {
    const { challengeModel, accountSize, trades } = tradeData;
    const dailyLimit = challengeModel === 'A' ? 5 : 3;
    const maxDailyLoss = (accountSize! * dailyLimit) / 100;

    // Simulate analysis results with enhanced formatting
    setTimeout(() => {
      addBotMessage(
        `# 📊 Trading Performance Analysis

## 🎯 Challenge Overview
- **Model:** ${challengeModel} (${dailyLimit}% Daily Drawdown)
- **Account Size:** $${accountSize?.toLocaleString()}
- **Current Status:** ✅ On Track

## 📋 Executive Summary
You are managing your overall risk well, but we need to keep a close eye on the daily drawdown limit of ${dailyLimit}% (${maxDailyLoss.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}).

## 🔍 Detailed Analysis
### Key Findings:
- **Risk Management:** Your overall risk management is solid
- **Trade Frequency:** Appropriate for your strategy
- **Win Rate:** Within acceptable parameters`,
        'analysis'
      );
    }, 1000);

    setTimeout(() => {
      addBotMessage(
        `## ⚠️ Risk Patterns Identified

> **Important Note:** Pattern recognition is critical for improving trading performance.

I noticed a pattern in your trading: you had several winning trades followed by a larger losing trade. This is very common and often happens when we get overconfident after wins.

### Performance Metrics:
- ✅ **Win Rate:** Above average for your trading style
- ✅ **Average Win Size:** Consistent and well-managed
- ❌ **Area for Improvement:** Post-winning trade discipline`,
        'warning'
      );
    }, 3000);

    setTimeout(() => {
      addBotMessage(
        `## 🎯 Recommendations

1. **Priority Action:** Set a hard maximum loss of 1% per trade
2. **Secondary Focus:** After any three consecutive winning trades, take a five-minute break
3. **Long-term Goal:** Develop a more structured post-win strategy

## 📈 Next Steps
Implement these changes and track your performance for the next week. We can then reassess and make further adjustments as needed.

How does this action plan sound to you?`,
        'success'
      );
    }, 5000);
  };

  const handleKeyPress = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      await handleSendMessage();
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