import { useState } from 'react';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  HStack,
  Label,
  Separator,
  Switch,
  Text,
  TextField,
  VStack,
  toast,
} from '@universal-ds/ui';

interface Workspace {
  name: string;
  notifications: boolean;
}

const initialWorkspace: Workspace = { name: 'Studio North', notifications: true };

export function WorkspaceDemo() {
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [draft, setDraft] = useState(initialWorkspace);
  const name = draft.name.trim();

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setDraft(workspace);
      }}
    >
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <HStack align="center" gap={3}>
            <Avatar name={workspace.name} />
            <VStack className="flex-1" gap={1}>
              <CardTitle>{workspace.name}</CardTitle>
              <CardDescription>Sample workspace</CardDescription>
            </VStack>
          </HStack>
        </CardHeader>
        <CardContent>
          <Separator />
          <HStack align="center" justify="between" wrap gap={2} className="pt-4">
            <Text variant="muted">Release notifications</Text>
            <Badge variant={workspace.notifications ? 'success' : 'outline'}>
              {workspace.notifications ? 'On' : 'Off'}
            </Badge>
          </HStack>
        </CardContent>
        <CardFooter>
          <DialogTrigger>Edit workspace</DialogTrigger>
        </CardFooter>
      </Card>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit workspace</DialogTitle>
          <DialogDescription>Try the settings without creating an account.</DialogDescription>
        </DialogHeader>
        <TextField
          label="Workspace name"
          value={draft.name}
          maxLength={48}
          onChangeText={(value) => setDraft((current) => ({ ...current, name: value }))}
        />
        <HStack align="center" justify="between" gap={2}>
          <Label nativeID="demo-notifications">Release notifications</Label>
          <Switch
            aria-labelledby="demo-notifications"
            checked={draft.notifications}
            onCheckedChange={(notifications) =>
              setDraft((current) => ({ ...current, notifications }))
            }
          />
        </HStack>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose
            variant="primary"
            disabled={!name}
            onPress={() => {
              setWorkspace({ ...draft, name });
              toast.success({ title: 'Workspace updated' });
            }}
          >
            Save changes
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
