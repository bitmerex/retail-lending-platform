import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGetMessages, usePostMessage, useGetVotes, useCastVote, useGetLoanConfig } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { MessageSquare, ThumbsUp, ThumbsDown, Send, Users } from 'lucide-react';
import { toast } from 'sonner';
import { DisbursementMethod, LoanType } from '../backend';

interface LoanDiscussionProps {
  loanId: bigint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function LoanDiscussion({ loanId, open, onOpenChange }: LoanDiscussionProps) {
  const [message, setMessage] = useState('');
  const { identity } = useInternetIdentity();
  
  const { data: loanConfig } = useGetLoanConfig(loanId);
  const { data: messages = [] } = useGetMessages(loanId);
  const { data: votes = [] } = useGetVotes(loanId);
  const postMessage = usePostMessage();
  const castVote = useCastVote();

  const handleSendMessage = () => {
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }

    postMessage.mutate(
      { loanId, content: message.trim() },
      {
        onSuccess: () => {
          setMessage('');
        },
      }
    );
  };

  const handleVote = (approve: boolean) => {
    castVote.mutate({ loanId, approve });
  };

  const currentUserPrincipal = identity?.getPrincipal().toString();
  const userVote = votes.find((v) => v.voter.toString() === currentUserPrincipal);

  const approveCount = votes.filter((v) => v.approve).length;
  const rejectCount = votes.filter((v) => !v.approve).length;

  const getLoanTypeLabel = (type: LoanType): string => {
    switch (type) {
      case LoanType.business: return 'Business';
      case LoanType.mortgage: return 'Mortgage';
      case LoanType.startup: return 'Startup';
      default: return 'Unknown';
    }
  };

  const getDisbursementLabel = (method: DisbursementMethod): string => {
    switch (method) {
      case DisbursementMethod.full: return 'Full Disbursement';
      case DisbursementMethod.staged: return 'Staged Disbursement';
      case DisbursementMethod.groupVoting: return 'Group Voting';
      default: return 'Unknown';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Loan Discussion & Voting</DialogTitle>
          <DialogDescription>
            Participate in group discussions and vote on loan disbursement
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Loan Details */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Loan Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {loanConfig ? (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">Type</p>
                      <p className="font-medium">{getLoanTypeLabel(loanConfig.loanType)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Amount</p>
                      <p className="font-medium">${Number(loanConfig.amount).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Interest Rate</p>
                      <p className="font-medium">{Number(loanConfig.interestRate)}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Duration</p>
                      <p className="font-medium">{Number(loanConfig.duration)} months</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Disbursement</p>
                      <p className="font-medium text-xs">{getDisbursementLabel(loanConfig.disbursementMethod)}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Loading loan details...</p>
                )}
              </CardContent>
            </Card>

            {/* Voting Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Group Voting
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Approve</span>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      {approveCount}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Reject</span>
                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                      {rejectCount}
                    </Badge>
                  </div>
                </div>

                <Separator />

                {userVote ? (
                  <div className="text-center p-3 rounded-lg bg-muted">
                    <p className="text-sm font-medium">
                      You voted: {userVote.approve ? '✓ Approve' : '✗ Reject'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Button
                      onClick={() => handleVote(true)}
                      disabled={castVote.isPending}
                      className="w-full"
                      variant="outline"
                    >
                      <ThumbsUp className="mr-2 h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      onClick={() => handleVote(false)}
                      disabled={castVote.isPending}
                      className="w-full"
                      variant="outline"
                    >
                      <ThumbsDown className="mr-2 h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Discussion Section */}
          <div className="lg:col-span-2 flex flex-col space-y-4">
            <Card className="flex-1 flex flex-col">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Discussion ({messages.length})
                </CardTitle>
                <CardDescription>
                  All users can participate in this discussion
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col space-y-4">
                <ScrollArea className="flex-1 pr-4" style={{ maxHeight: '400px' }}>
                  {messages.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No messages yet</p>
                      <p className="text-sm mt-1">Start the discussion</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msg, idx) => {
                        const senderStr = msg.sender.toString();
                        return (
                          <div key={idx} className="flex gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {senderStr.substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium">
                                  {senderStr.substring(0, 8)}...
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(Number(msg.timestamp) / 1000000).toLocaleString()}
                                </p>
                              </div>
                              <p className="text-sm text-muted-foreground">{msg.content}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>

                <div className="flex gap-2">
                  <Textarea
                    placeholder="Type your message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="flex-1 min-h-[60px]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={postMessage.isPending || !message.trim()}
                    size="icon"
                    className="h-[60px] w-[60px]"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
