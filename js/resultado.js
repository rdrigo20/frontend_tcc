document.addEventListener('DOMContentLoaded', async () => {

    // ==========================================
    // 1. AUTENTICAÇÃO E PARÂMETROS DA URL
    // ==========================================
    const userId = localStorage.getItem('user_id');
    if (!userId) {
        window.location.href = 'login.html';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const chatId = urlParams.get('id');

    if (!chatId) {
        alert('Nenhuma conversa selecionada para compilação.');
        window.location.href = 'dashboard.html';
        return;
    }

    const BASE_URL = 'http://localhost/arquivos_wordpress/wp-json/api';

    // Elementos da Interface
    const subtituloConversa = document.getElementById('subtitulo-conversa');
    const linkVoltarChat = document.getElementById('link-voltar-chat');
    const badgeStatus = document.getElementById('badge-status');
    const listaValidacoes = document.getElementById('lista-validacoes');
    const scriptOutput = document.getElementById('script-output');
    const btnCopiarScript = document.getElementById('btn-copiar-script');
    const btnBaixarScript = document.getElementById('btn-baixar-script');
    const btnBaixarJson = document.getElementById('btn-baixar-json');

    // Garante que o botão "Voltar ao Chat" reabra exatamente esta conversa
    linkVoltarChat.href = `chat.html?id=${chatId}`;

    let configAtual = null;
    let scriptFinal = '';

    // ==========================================
    // 2. EXPRESSÕES REGULARES (CAMADA DETERMINÍSTICA)
    // ==========================================
    const REGEX = {
        // Nomes válidos de interfaces Linux (ex: eth0, ens33, enp0s3, wlan0)
        interface: /^[a-zA-Z0-9_-]{1,15}$/,

        // Endereço IPv4 puro com octetos estritamente entre 0 e 255
        ipv4: /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,

        // Endereço IPv4 seguido obrigatoriamente de máscara CIDR (/0 a /32)
        cidr: /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\/(3[0-2]|[12]?[0-9])$/,

        // Políticas padrão aceitas pelo Netfilter/IPTables
        politica: /^(ACCEPT|DROP|REJECT)$/,

        // Protocolos de transporte suportados
        protocolo: /^(tcp|udp)$/,

        // Cadeias (chains) suportadas para serviços
        chain: /^(INPUT|FORWARD)$/,

        // Estados válidos do módulo conntrack
        estadoConntrack: /^(ESTABLISHED|RELATED|NEW|INVALID)$/
    };

    // ==========================================
    // 3. FUNÇÕES AUXILIARES DE LOG VISUAL
    // ==========================================
    function adicionarLogValidacao(titulo, detalhe, sucesso) {
        const item = document.createElement('div');
        item.className = `p-2.5 rounded border text-xs ${
            sucesso 
                ? 'bg-green-50 border-green-200 text-green-800' 
                : 'bg-red-50 border-red-300 text-red-800 font-semibold'
        }`;

        const icone = sucesso ? '✔' : '✖';
        item.innerHTML = `
            <div class="flex items-start gap-2">
                <span class="font-bold">${icone}</span>
                <div>
                    <div class="font-bold">${titulo}</div>
                    <div class="opacity-90 mt-0.5 font-mono">${detalhe}</div>
                </div>
            </div>
        `;
        listaValidacoes.appendChild(item);
    }

    // ==========================================
    // 4. MOTOR DE VALIDAÇÃO + COMPILAÇÃO
    // ==========================================
    function validarECompilar(cfg) {
        listaValidacoes.innerHTML = '';
        const linhas = [];

        linhas.push('#!/bin/bash');
        linhas.push('# Script gerado automaticamente pelo Assistente IBN');
        linhas.push(`# Sessao ID: ${chatId} | Data: ${new Date().toLocaleString('pt-BR')}`);
        linhas.push('');

        // 1. Flush inicial
        linhas.push('# 1. Limpando regras e cadeias anteriores');
        linhas.push('iptables -F');
        linhas.push('iptables -t nat -F');
        linhas.push('iptables -X');
        linhas.push('');

        // 2. Validação das Interfaces (WAN / LAN)
        let wan = '';
        let lan = '';
        if (cfg.interfaces && typeof cfg.interfaces === 'object') {
            if (cfg.interfaces.wan) {
                wan = String(cfg.interfaces.wan).trim();
                if (!REGEX.interface.test(wan)) {
                    throw new Error(`Interface WAN inválida no Regex: "${wan}"`);
                }
                adicionarLogValidacao('Interface WAN', `${wan} (Regex OK)`, true);
            }
            if (cfg.interfaces.lan) {
                lan = String(cfg.interfaces.lan).trim();
                if (!REGEX.interface.test(lan)) {
                    throw new Error(`Interface LAN inválida no Regex: "${lan}"`);
                }
                adicionarLogValidacao('Interface LAN', `${lan} (Regex OK)`, true);
            }
        }

        // 3. Validação da Rede Local (lan_network em CIDR)
        let lanNet = '';
        if (cfg.lan_network) {
            lanNet = String(cfg.lan_network).trim();
            if (!REGEX.cidr.test(lanNet)) {
                throw new Error(`Rede LAN fora do padrão CIDR: "${lanNet}"`);
            }
            adicionarLogValidacao('Sub-rede LAN (CIDR)', `${lanNet} (Regex OK)`, true);
        }

        // 4. Políticas Padrão (Default Policies)
        const pol = cfg.policies || { input: 'ACCEPT', forward: 'ACCEPT', output: 'ACCEPT' };
        const pIn = String(pol.input || 'ACCEPT').toUpperCase();
        const pFwd = String(pol.forward || 'ACCEPT').toUpperCase();
        const pOut = String(pol.output || 'ACCEPT').toUpperCase();

        if (!REGEX.politica.test(pIn) || !REGEX.politica.test(pFwd) || !REGEX.politica.test(pOut)) {
            throw new Error(`Política padrão inválida detectada (${pIn}/${pFwd}/${pOut}).`);
        }
        adicionarLogValidacao('Políticas Padrão', `INPUT=${pIn}, FORWARD=${pFwd}, OUTPUT=${pOut}`, true);

        linhas.push('# 2. Políticas Padrão');
        linhas.push(`iptables -P INPUT ${pIn}`);
        linhas.push(`iptables -P FORWARD ${pFwd}`);
        linhas.push(`iptables -P OUTPUT ${pOut}`);
        linhas.push('');

        // 5. Loopback (Obrigatório para estabilidade do sistema)
        linhas.push('# 3. Interface de Loopback');
        linhas.push('iptables -A INPUT -i lo -j ACCEPT');
        linhas.push('iptables -A OUTPUT -o lo -j ACCEPT');
        linhas.push('');

        // 6. Descarte de Pacotes Inválidos
        if (cfg.drop_invalid === true) {
            linhas.push('# 4. Descarte de pacotes com estado INVALID');
            linhas.push('iptables -A INPUT -m conntrack --ctstate INVALID -j DROP');
            linhas.push('iptables -A FORWARD -m conntrack --ctstate INVALID -j DROP');
            linhas.push('');
            adicionarLogValidacao('Proteção INVALID', 'Descarte de pacotes corrompidos ativado', true);
        }

        // 7. Stateful Inspection (connection_states)
        if (Array.isArray(cfg.connection_states) && cfg.connection_states.length > 0) {
            const estadosValidados = cfg.connection_states.map(st => {
                const limpo = String(st).trim().toUpperCase();
                if (!REGEX.estadoConntrack.test(limpo)) {
                    throw new Error(`Estado conntrack inválido: "${limpo}"`);
                }
                return limpo;
            });

            const listaEstados = estadosValidados.join(',');
            linhas.push('# 5. Stateful Inspection (Conexões estabelecidas/relacionadas)');
            linhas.push(`iptables -A INPUT -m conntrack --ctstate ${listaEstados} -j ACCEPT`);
            linhas.push(`iptables -A FORWARD -m conntrack --ctstate ${listaEstados} -j ACCEPT`);
            linhas.push('');
            adicionarLogValidacao('Stateful Inspection', `Estados: ${listaEstados}`, true);
        }

        // 8. Bloqueio Explícito de IPs (Precedência antes das liberações!)
        if (Array.isArray(cfg.blocked_ips) && cfg.blocked_ips.length > 0) {
            linhas.push('# 6. Bloqueio explícito de IPs/Sub-redes');
            cfg.blocked_ips.forEach(ipItem => {
                const cidr = String(ipItem).trim();
                if (!REGEX.cidr.test(cidr)) {
                    throw new Error(`IP bloqueado fora do padrão CIDR: "${cidr}"`);
                }
                linhas.push(`iptables -A INPUT -s ${cidr} -j DROP`);
                linhas.push(`iptables -A FORWARD -s ${cidr} -j DROP`);
            });
            linhas.push('');
            adicionarLogValidacao('Lista de Bloqueios', `${cfg.blocked_ips.length} endereço(s) CIDR validados`, true);
        }

        // 9. Roteamento, NAT (Masquerade) e Internet Livre para LAN
        const natAtivo = cfg.nat === true;
        const lanLivre = cfg.lan_free_internet === true;

        if (natAtivo || lanLivre) {
            linhas.push('# 7. Roteamento e NAT');
            linhas.push('echo 1 > /proc/sys/net/ipv4/ip_forward');

            if (natAtivo) {
                if (!wan || !lanNet) {
                    throw new Error('NAT ativado exige "interfaces.wan" e "lan_network" configurados.');
                }
                linhas.push(`iptables -t nat -A POSTROUTING -s ${lanNet} -o ${wan} -j MASQUERADE`);
                adicionarLogValidacao('NAT (Masquerade)', `${lanNet} -> saída via ${wan}`, true);
            }

            if (lanLivre) {
                if (!wan || !lan) {
                    throw new Error('lan_free_internet exige "interfaces.wan" e "interfaces.lan" configurados.');
                }
                linhas.push(`iptables -A FORWARD -i ${lan} -o ${wan} -j ACCEPT`);
                adicionarLogValidacao('Tráfego LAN -> WAN', `Encaminhamento livre de ${lan} para ${wan}`, true);
            }
            linhas.push('');
        }

        // 10. Liberação de Serviços e Port Forwarding (DNAT)
        if (Array.isArray(cfg.services) && cfg.services.length > 0) {
            linhas.push('# 8. Regras de Serviços e Redirecionamento de Portas');

            cfg.services.forEach((srv, index) => {
                const nome = srv.name || `Servico_${index + 1}`;
                const porta = Number(srv.port);
                const proto = String(srv.protocol || '').toLowerCase().trim();
                const chain = String(srv.chain || '').toUpperCase().trim();

                if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
                    throw new Error(`Porta inválida no serviço "${nome}": ${srv.port}`);
                }
                if (!REGEX.protocolo.test(proto)) {
                    throw new Error(`Protocolo inválido no serviço "${nome}": "${proto}"`);
                }
                if (!REGEX.chain.test(chain)) {
                    throw new Error(`Chain inválida no serviço "${nome}": "${chain}"`);
                }

                linhas.push(`# Serviço: ${nome}`);

                let ipInterno = '';
                if (chain === 'FORWARD') {
                    if (!srv.internal_ip) {
                        throw new Error(`Serviço FORWARD "${nome}" exige "internal_ip".`);
                    }
                    // Remove eventual sufixo /32 caso a IA tenha inserido
                    ipInterno = String(srv.internal_ip).split('/')[0].trim();

                    if (!REGEX.ipv4.test(ipInterno)) {
                        throw new Error(`internal_ip inválido no serviço "${nome}": "${ipInterno}"`);
                    }

                    const filtroWan = wan ? `-i ${wan} ` : '';
                    linhas.push(`iptables -t nat -A PREROUTING ${filtroWan}-p ${proto} --dport ${porta} -j DNAT --to-destination ${ipInterno}:${porta}`);
                }

                const origens = Array.isArray(srv.allowed_from) && srv.allowed_from.length > 0 
                    ? srv.allowed_from 
                    : ['any'];

                origens.forEach(orig => {
                    const origStr = String(orig).trim();
                    let filtroOrigem = '';

                    if (origStr === 'lan') {
                        if (!lanNet) {
                            throw new Error(`Serviço "${nome}" usa origem "lan", mas "lan_network" não está definido.`);
                        }
                        filtroOrigem = `-s ${lanNet} `;
                    } else if (origStr !== 'any') {
                        if (!REGEX.cidr.test(origStr)) {
                            throw new Error(`Origem inválida em allowed_from ("${nome}"): "${origStr}"`);
                        }
                        filtroOrigem = `-s ${origStr} `;
                    }

                    if (chain === 'INPUT') {
                        linhas.push(`iptables -A INPUT ${filtroOrigem}-p ${proto} --dport ${porta} -j ACCEPT`);
                    } else {
                        linhas.push(`iptables -A FORWARD ${filtroOrigem}-d ${ipInterno} -p ${proto} --dport ${porta} -j ACCEPT`);
                    }
                });

                adicionarLogValidacao(`Serviço: ${nome}`, `${chain} | ${porta}/${proto.toUpperCase()} (Regex OK)`, true);
            });
            linhas.push('');
        }

        return linhas.join('\n');
    }

    // ==========================================
    // 5. BUSCA DA CONFIGURAÇÃO SALVA NO WORDPRESS
    // ==========================================
    async function carregarECompilar() {
        try {
            const response = await fetch(`${BASE_URL}/conversa/${chatId}`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });

            if (!response.ok) throw new Error('Falha ao buscar a configuração no servidor.');

            const data = await response.json();
            subtituloConversa.textContent = `Sessão: ${data.title}`;

            if (!data.meta || !data.meta.config_atual) {
                throw new Error('Nenhuma configuração JSON encontrada nesta conversa.');
            }

            configAtual = data.meta.config_atual;
            btnBaixarJson.disabled = false;

            // Executa a validação por Regex e gera o script
            scriptFinal = validarECompilar(configAtual);

            // Sucesso na compilação
            badgeStatus.textContent = 'Validado (Regex OK)';
            badgeStatus.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-100 text-green-800';
            scriptOutput.textContent = scriptFinal;

            btnCopiarScript.disabled = false;
            btnBaixarScript.disabled = false;

        } catch (erro) {
            console.error('Erro na compilação:', erro);
            badgeStatus.textContent = 'Erro de Validação';
            badgeStatus.className = 'text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-800';
            
            adicionarLogValidacao('Falha na Compilação', erro.message, false);
            scriptOutput.className = 'text-xs sm:text-sm text-red-400 font-mono whitespace-pre-wrap';
            scriptOutput.textContent = `# COMPILAÇÃO ABORTADA POR SEGURANÇA\n# Motivo: ${erro.message}\n\nVolte ao chat e peça para a IA corrigir o parâmetro inválido.`;
        }
    }

    // ==========================================
    // 6. BOTÕES DE CÓPIA E DOWNLOAD
    // ==========================================
    btnCopiarScript.addEventListener('click', async () => {
        if (!scriptFinal) return;
        await navigator.clipboard.writeText(scriptFinal);
        const textoOriginal = btnCopiarScript.textContent;
        btnCopiarScript.textContent = 'Copiado!';
        setTimeout(() => { btnCopiarScript.textContent = textoOriginal; }, 2000);
    });

    btnBaixarScript.addEventListener('click', () => {
        if (!scriptFinal) return;
        baixarArquivo(scriptFinal, `firewall_sessao_${chatId}.sh`, 'text/x-shellscript');
    });

    btnBaixarJson.addEventListener('click', () => {
        if (!configAtual) return;
        baixarArquivo(JSON.stringify(configAtual, null, 2), `config_sessao_${chatId}.json`, 'application/json');
    });

    function baixarArquivo(conteudo, nomeArquivo, tipoMime) {
        const blob = new Blob([conteudo], { type: tipoMime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nomeArquivo;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Inicia o processo ao abrir a página
    carregarECompilar();
});