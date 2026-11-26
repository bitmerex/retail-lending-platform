import { useState, useEffect } from 'react';
import { Principal } from '@icp-sdk/core/principal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { X, Search, User } from 'lucide-react';
import { toast } from 'sonner';

interface RecipientSelectorProps {
  selectedRecipients: Principal[];
  onRecipientsChange: (recipients: Principal[]) => void;
}

export default function RecipientSelector({ selectedRecipients, onRecipientsChange }: RecipientSelectorProps) {
  const [searchInput, setSearchInput] = useState('');
  const [recentContacts, setRecentContacts] = useState<Principal[]>([]);

  // Mock recent contacts - in a real app, this would come from backend
  useEffect(() => {
    // For demo purposes, we'll keep this empty
    // In production, you'd fetch from backend: useGetRecentContacts()
    setRecentContacts([]);
  }, []);

  const handleAddRecipient = () => {
    if (!searchInput.trim()) {
      toast.error('Please enter a principal ID');
      return;
    }

    try {
      const principal = Principal.fromText(searchInput.trim());
      
      // Check if already added
      if (selectedRecipients.some(r => r.toString() === principal.toString())) {
        toast.error('Recipient already added');
        return;
      }

      onRecipientsChange([...selectedRecipients, principal]);
      setSearchInput('');
      toast.success('Recipient added');
    } catch (error) {
      toast.error('Invalid principal ID format');
    }
  };

  const handleRemoveRecipient = (principal: Principal) => {
    onRecipientsChange(selectedRecipients.filter(r => r.toString() !== principal.toString()));
  };

  const handleAddFromRecent = (principal: Principal) => {
    if (selectedRecipients.some(r => r.toString() === principal.toString())) {
      toast.error('Recipient already added');
      return;
    }

    onRecipientsChange([...selectedRecipients, principal]);
    toast.success('Recipient added');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddRecipient();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Enter principal ID or search users..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyPress={handleKeyPress}
            className="pl-9"
          />
        </div>
        <Button type="button" onClick={handleAddRecipient} variant="secondary">
          Add
        </Button>
      </div>

      {selectedRecipients.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Selected Recipients ({selectedRecipients.length})</p>
          <ScrollArea className="h-24 rounded-md border p-2">
            <div className="flex flex-wrap gap-2">
              {selectedRecipients.map((recipient) => (
                <Badge key={recipient.toString()} variant="secondary" className="pr-1">
                  <span className="max-w-[200px] truncate">
                    {recipient.toString().slice(0, 10)}...{recipient.toString().slice(-8)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                    onClick={() => handleRemoveRecipient(recipient)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {recentContacts.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Recent Contacts</p>
          <div className="flex flex-wrap gap-2">
            {recentContacts.map((contact) => (
              <Button
                key={contact.toString()}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddFromRecent(contact)}
                className="text-xs"
              >
                <User className="h-3 w-3 mr-1" />
                {contact.toString().slice(0, 8)}...
              </Button>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Enter principal IDs of lenders you want to send this private offer to. You can add multiple recipients.
      </p>
    </div>
  );
}
