import { useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { resetStores } from '@/stores/all-stores';

export function RestoreDefaultsButton() {
  const [isConfirming, setIsConfirming] = useState(false);

  function restoreDefaults() {
    resetStores();
    setIsConfirming(false);
    toast.success('The default settings are back');
  }

  return (
    <>
      <Button variant="outline" onClick={() => setIsConfirming(true)}>
        Restore defaults
      </Button>
      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title="Restore the default settings?"
        description="The theme, the sidebar, tables and dates go back to how they were at first."
        confirmLabel="Restore defaults"
        pendingLabel="Restoring"
        onConfirm={restoreDefaults}
      />
    </>
  );
}
