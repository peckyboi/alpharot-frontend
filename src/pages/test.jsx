import { useState, useEffect } from "react"
import { Button } from "@/components/retroui/Button"

export default function TestPage() {
    const [dark, setDark] = useState(false)

    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark)
    }, [dark])

    return (
        <div className="min-h-screen bg-background p-8">
            <Button onClick={() => setDark(d => !d)}>
                {dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            </Button>
            <Button>Click Me!</Button>
        </div>
    )
}
