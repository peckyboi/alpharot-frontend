import { useState } from 'react';
import DefinitionsTab from '../components/dictionary-management/DefinitionsTab.jsx';
import ExamplesTab from '../components/dictionary-management/ExamplesTab';
import { Text } from '@/components/retroui/Text';

export default function DictionaryManagementPage() {
    const [activeTab, setActiveTab] = useState('definitions');

    return (
        <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-6xl mx-auto">
                <Text as="h2" className="mb-1">Dictionary Management</Text>
                <Text as="p" className="text-muted-foreground mb-6">
                    Review and moderate user-submitted definitions and examples for approved tags
                </Text>

                {/* Tabs */}
                <div className="flex gap-8 mb-6 border-b-2 border-black">
                    <button
                        onClick={() => setActiveTab('definitions')}
                        className={`pb-2 font-bold text-sm transition border-b-2 cursor-pointer ${
                            activeTab === 'definitions'
                                ? 'text-foreground border-foreground'
                                : 'text-muted-foreground border-transparent hover:text-foreground'
                        }`}
                    >
                        Definitions
                    </button>
                    <button
                        onClick={() => setActiveTab('examples')}
                        className={`pb-2 font-bold text-sm transition border-b-2 cursor-pointer ${
                            activeTab === 'examples'
                                ? 'text-foreground border-foreground'
                                : 'text-muted-foreground border-transparent hover:text-foreground'
                        }`}
                    >
                        Examples
                    </button>
                </div>

                {activeTab === 'definitions' ? <DefinitionsTab /> : <ExamplesTab />}
            </div>
        </main>
    );
}