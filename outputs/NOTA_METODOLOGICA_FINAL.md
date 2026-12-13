# Nota metodológica da reanálise final

## Análise principal

A análise principal utilizou CID-10 C00-C97 e taxas por
100.000 pessoas-ano de 18 a 64 anos nas 27 UFs.

Spearman:
rho = 0.1224745484
p = 0.5428020845

Bootstrap 95%:
-0.2257
a
0.4278

## Sensibilidade de denominador

A análise pré-especificada usando volume de casos oncológicos
produziu:

rho = -0.4862
p = 0.0101

## Sensibilidade de comparabilidade previdenciária

Restrição do SINAN aos códigos 01, 05, 08 e 10:

n = 261
rho = 0.1852
p = 0.3551

Esta análise é pós hoc exploratória.

## Sensibilidade de composição diagnóstica

A exclusão de C44 e C73 removeu:

SINAN:
974/1753
(55.56%)

INSS:
367/868
(42.28%)

Mantendo exatamente o mesmo denominador populacional
da análise principal:

rho = -0.0223
p = 0.9122

Portanto, a exclusão de C44/C73 não produziu a correlação
-0.3658 quando o denominador populacional foi mantido.

O valor aproximadamente -0.3658 pertence a uma especificação
distinta, em que C44/C73 também foram retirados do denominador
de volume oncológico:

rho = -0.3658
p = 0.0606

Essa especificação altera simultaneamente composição diagnóstica
e denominador e não deve ser descrita como efeito isolado
da exclusão de C44/C73.

## SIT_TRAB

O domínio oficial do campo SIT_TRAB contém códigos 01-12
e 99 (ignorado).

Código 00 não pertence ao domínio válido.

Completude corrigida:
1563/1753
= 89.16%.

## Interpretação geral

Os resultados não sustentam uma associação territorial estável
em direção ou magnitude entre notificações de câncer relacionado
ao trabalho no SINAN e concessões acidentárias do INSS.

A estimativa principal foi pequena e imprecisa.
A associação mostrou sensibilidade à escolha do denominador,
enquanto a exclusão de C44/C73, mantendo o denominador
populacional, aproximou a correlação de zero.

Nenhuma dessas análises permite inferência individual,
causalidade, subnotificação individual ou negativa individual
de benefício.
