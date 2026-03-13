import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function NeobrutalismTestPage() {
  const [email, setEmail] = useState("");
  const [count, setCount] = useState(0);

  const status = useMemo(() => {
    if (!email) {
      return "Idle";
    }

    return email.includes("@") ? "Looks good" : "Missing @";
  }, [email]);

  return (
    <div className="min-h-screen bg-background p-6 md:p-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Neobrutalism Components Test Page</CardTitle>
            <CardDescription>
              Visual smoke test for installed Neobrutalism UI components.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Default Badge</Badge>
              <Badge variant="neutral">Neutral Badge</Badge>
              <Badge>{status}</Badge>
            </div>

            <div className="grid gap-3 md:max-w-md">
              <label className="text-sm font-base" htmlFor="neo-email">
                Email Input Test
              </label>
              <Input
                id="neo-email"
                type="email"
                value={email}
                placeholder="you@example.com"
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-3">
            <Button onClick={() => setCount((value) => value + 1)}>
              Count +1 ({count})
            </Button>
            <Button variant="neutral" onClick={() => setCount(0)}>
              Reset Count
            </Button>
            <Button variant="reverse">Reverse</Button>
            <Button variant="noShadow">No Shadow</Button>
          </CardFooter>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>
                Hover each button to verify shadow and offset behavior.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button>Default</Button>
              <Button variant="neutral">Neutral</Button>
              <Button variant="reverse">Reverse</Button>
              <Button variant="noShadow">No Shadow</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Form Card</CardTitle>
              <CardDescription>
                Basic card + input + actions layout sample.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input type="text" placeholder="Project name" />
              <Input type="text" placeholder="Team name" />
            </CardContent>
            <CardFooter className="flex gap-3">
              <Button>Save</Button>
              <Button variant="neutral">Cancel</Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default NeobrutalismTestPage;
