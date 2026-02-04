import React from 'react';

export default function UserProfilePage(){

    //const [isEditing, setIsEditing] = useState(false);
    // const [activeTab, setActiveTab] = useState('completed');

    return(
        <main className="flex flex-1 flex-col items-center bg-black text-white">

            {/* 1. Edit Profile */}
            <h1 className="text-3xl font-bold mb-10 pt-10">Edit Profile</h1>

            {/*2. Avatar Icon */}
            <div className="flex flex-col items-center mb-12">
                {/*2.1 Hold the image */}
                <div className="rounded-full">
                    {/* To note that the src is to be replaced with actual image */}
                    <img
                        src="https://placehold.co/150x150/8B2D2D/FFFFFF?text=Avatar"
                        alt="Profile"
                        className="rounded-full object-cover mb-5"
                    />
                </div>

                {/*2.2 Holds the change icon text */}
                <div>
                    <button type="button" className="bg-transparent border border-transparent hover:border-gray-400 px-4 py-2 rounded-full">Change Photo</button>
                </div>
            </div>

            {/* Edit Fields */}
            <InputRow label="Name" value="Ballerina Cappuccina"/>
            <InputRow label="Username" value="ballerina_cappuccina"/>
            <InputRow label="Bio" value="" placeholder="Add a bio to your profile"/>
        </main>

    );
}

//Helper function used to create the rows that get repeated later
function InputRow({label, value, placeholder}){
    return(
    //idea: split into two, left label and right label with arrow
    <div className="flex w-full max-w-md justify-between items-center py-2">
        <span className="text-white text-left font-medium w-1/3">
        {label}
        </span>

        <div className="text-right">
            {value?
                (<span className="text-gray-300 text-right">{value} ></span>) :
                (<span className="text-gray-500 text-right">{placeholder} ></span>)
            }
        </div>
    </div>
    );
}