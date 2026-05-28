import os
from dotenv import load_dotenv
import requests
import json

# Load the variables from your .env file
load_dotenv() 
env_path = 'h/f.env'

# Load the environment variables
load_dotenv(dotenv_path=env_path)


# First API call with reasoning
response = requests.post(
  url="https://openrouter.ai/api/v1/chat/completions",
  headers={
    "Authorization": "Bearer "+ os.environ.get("OPENROUTER_API_KEY") ,
    "Content-Type": "application/json",
  },
  data=json.dumps({
    "model": "google/gemma-4-26b-a4b-it:free",
    "messages": [
        {
          "role": "user",
          "content": "How many r's are in the word 'strawberry'?"
        }
      ],
    "reasoning": {"enabled": True}
  })
)

# Extract the assistant message with reasoning_details
response = response.json()['choices'][0]['message']['content']
print(response)
