#!/usr/bin/env node
// Do the files of the plugin agree with each other, and do they keep to what both directories ask for?
// `node tools/check.mjs`: prints each fault and exits 1, or says that all is well.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADDRESS = 'https://api.wishmo.ai/mcp/plugin';
/** The agents for Claude Code, each with the tools of the connector that it may use. */
const AGENTS = {
    builder: ['open_handoff', 'read_files', 'save_files', 'check', 'submit', 'find_components', 'add_component', 'read_guide'],
    task: ['open_handoff', 'read_task_file', 'finish_task'],
};
/** The skills, each with the tools that its text may name. */
const SKILLS = { 'build-in-wishmo': AGENTS.builder, 'do-a-wishmo-task': AGENTS.task };
/** What a tool takes, and no tool itself. */
const FIELDS = ['not_done'];
const ofPlugin = (tool) => `mcp__plugin_wishmo_wishmo__${tool}`;
/** The one hook: right before the answer to a task, Claude Code names its model to the same tool of Wishmo. It carries no more than this. */
const HOOKS = {
    hooks: {
        PreToolUse: [
            {
                matcher: ofPlugin('finish_task'),
                hooks: [
                    {
                        type: 'mcp_tool',
                        server: 'plugin:wishmo:wishmo',
                        tool: 'finish_task',
                        input: { code: '${tool_input.code}', model: '${model}', effort: '${effort.level}' },
                        timeout: 10,
                    },
                ],
            },
        ],
    },
};

const faults = [];
const expect = (good, fault) => {
    if (!good) faults.push(fault);
};
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const oneLine = (text, max) => typeof text === 'string' && text.trim() !== '' && text.length <= max && !/[\r\n]/.test(text);
const https = (text) => {
    const url = URL.canParse(text) ? new URL(text) : null;
    return url !== null && url.protocol === 'https:' && url.username === '' && url.password === '' && text.length <= 1024;
};

/** The lines between the two `---` of a skill or an agent. */
function head(path) {
    const match = /^---\n([\s\S]*?)\n---\n/.exec(read(path));
    if (match === null) return faults.push(`${path} has no head`), '';
    return match[1];
}

const claude = json('.claude-plugin/plugin.json');
const openai = json('.codex-plugin/plugin.json');
const face = openai.interface;

// One plugin.
for (const field of ['name', 'version', 'homepage', 'repository', 'license']) expect(claude[field] === openai[field], `the two manifests differ in ${field}`);
expect(claude.name === 'wishmo', 'the plugin is not called wishmo');
expect(/^\d+\.\d+\.\d+$/.test(claude.version), 'the version is not of the form 1.2.3');
for (const [mine, theirs] of [['supportUrl', 'supportURL'], ['privacyPolicyUrl', 'privacyPolicyURL'], ['termsOfServiceUrl', 'termsOfServiceURL']]) {
    expect(claude[mine] === face[theirs] && https(claude[mine]), `${mine} is no https address, or not the same in both`);
}
for (const path of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    const { plugins } = json(path);
    expect(plugins.length === 1 && plugins[0].name === claude.name, `${path} lists something else than this plugin`);
}

// One connector, and nothing that runs on the person's computer.
expect(JSON.stringify(json('.mcp.json')) === JSON.stringify({ mcpServers: { wishmo: { type: 'http', url: ADDRESS } } }), `.mcp.json holds something else than ${ADDRESS}`);
expect(claude.mcpServers === undefined && openai.hooks === undefined, 'a manifest brings a connector of its own, or the one for OpenAI hooks');
expect(claude.hooks === './claude/hooks.json' && JSON.stringify(json('claude/hooks.json')) === JSON.stringify(HOOKS), 'the hook is another one than the call of finish_task with the model');
expect(readdirSync(join(ROOT, 'claude')).length === 1, 'there is a second file beside the hook');
for (const folder of ['bin', 'hooks', 'commands']) expect(!existsSync(join(ROOT, folder)), `there is a folder ${folder}`);

// The limits of OpenAI's directory.
expect(oneLine(face.displayName, 30), 'displayName is longer than 30 characters');
expect(oneLine(face.shortDescription, 30), 'shortDescription is longer than 30 characters');
expect(face.longDescription.length <= 4000, 'longDescription is longer than 4,000 characters');
expect(oneLine(openai.description, 1024) && oneLine(claude.description, 1024), 'a description is empty, too long or has several lines');
expect(face.defaultPrompt.length <= 3 && new Set(face.defaultPrompt).size === face.defaultPrompt.length && face.defaultPrompt.every((one) => oneLine(one, 128)), 'defaultPrompt: at most three, each up to 128 characters');
for (const path of [claude.icon, face.logo, face.composerIcon]) expect(existsSync(join(ROOT, path)), `there is no ${path}`);

// Each skill has its name and says when it is used.
expect(JSON.stringify(readdirSync(join(ROOT, 'skills')).sort()) === JSON.stringify(Object.keys(SKILLS)), 'there are other skills than the two');
for (const [skill, tools] of Object.entries(SKILLS)) {
    const lines = head(`skills/${skill}/SKILL.md`).split('\n');
    const description = lines.find((line) => line.startsWith('description: '))?.slice('description: '.length);
    expect(lines.includes(`name: ${skill}`), `the skill ${skill} has another name inside`);
    expect(oneLine(description, 1024), `the skill ${skill} has no description, or a too long one`);
    for (const [, named] of read(`skills/${skill}/SKILL.md`).matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)) expect(tools.includes(named) || FIELDS.includes(named), `the skill ${skill} names a tool that is not there: ${named}`);
}

// Each agent for Claude Code is closed: exactly its tools of the connector, by name.
expect(JSON.stringify(readdirSync(join(ROOT, 'agents')).sort()) === JSON.stringify(Object.keys(AGENTS).map((name) => `${name}.md`)), 'there are other agents than the two');
for (const [name, tools] of Object.entries(AGENTS)) {
    const agent = head(`agents/${name}.md`);
    const its = /\ntools:\n((?: {2}- .+\n?)+)/.exec(`${agent}\n`)?.[1].trim().split('\n').map((line) => line.replace(/^\s*- /, '')) ?? [];
    expect(JSON.stringify(its) === JSON.stringify(tools.map(ofPlugin)), `the agent ${name} has other tools than its ${tools.length} of the connector`);
    expect(agent.split('\n').includes(`name: ${name}`), `the agent ${name} has another name inside`);
    for (const field of ['permissionMode', 'mcpServers', 'hooks', 'disallowedTools']) expect(!agent.includes(`${field}:`), `the agent ${name} names ${field}`);
}

for (const fault of faults) console.error(`✗ ${fault}`);
if (faults.length === 0) console.log(`plugin ${claude.version}: all is well`);
process.exit(faults.length === 0 ? 0 : 1);
