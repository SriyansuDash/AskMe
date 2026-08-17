import { ChatMistralAI } from '@langchain/mistralai';
import { config } from 'dotenv';
import { HumanMessage, AIMessage, AIMessageChunk, SystemMessage, tool, createAgent } from 'langchain';
import rl from 'readline/promises';
import * as z from 'zod'
import { tavily } from "@tavily/core"

config();

const tavly = tavily({ apiKey: process.env.TAVILY_API_KEY });

const model = new ChatMistralAI({
    model: 'mistral-small-latest',
    apiKey: process.env.MISTALAI_API_KEY
});

const getLatestUpdate = async (query) => {
    const response = await tavly.search(query);
    const answers = response.results;
    const results = answers.map(result => result.content).join('\n\n');
    return results;

}

const getLatestUpdateTool = tool(
    getLatestUpdate,
    {
        name: 'get_latest_update',
        description: "Get latest Update about any topic",
        schema: z.string().describe("The topic to get latest informationn ")
    }
);

const agent = createAgent({
    model,
    tools: [getLatestUpdateTool]
})


const readData = rl.createInterface({
    input: process.stdin,
    output: process.stdout
})


const exitCommands = ['exit', 'quit', 'bye', 'goodbye'];

const shouldStop = (input) => exitCommands.includes(input.trim().toLowerCase());

const messages = [
    new SystemMessage(`Your name is Joe and you are a very coding expert you are up to date every single day till today which is ${new Date().toLocaleDateString()}`)
];

while (true) {
    const userCommand = await readData.question("User : ");

    if (shouldStop(userCommand)) {
        console.log("Quiting the chat...");
        readData.close();
        break;
    }

    messages.push(new HumanMessage(userCommand));
    const modelResponse = await agent.stream({ messages }, { streamMode: 'messages' });
    process.stdout.write("Model : ");
    let modelText = '';
    for await (const [chunk] of modelResponse) {
        if (chunk instanceof AIMessageChunk) {

            process.stdout.write(chunk.text);
            modelText += chunk.text;
        }
    }
    messages.push(new AIMessage(modelText));
    process.stdout.write('\n');
}