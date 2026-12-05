module.exports = grammar({
  name: 'clips',
  extras: $ => [
  $.comment_line,
  /[\s\t\n]/
  ],

  conflicts: $ => [
    [$._fact_name, $._plain_fact_name],
  ],

  rules: {
    CLIPS_program: $ => repeat(choice($.construct, $.function_call)),
    global_assignment: $ => seq($.global_variable, '=', $._expression),

    global_variable: $ => /\?\*[^\s"()\&|<~]*\*/,

    _class_name: $ => $.name,
    _message_name: $ => $.name,
    _deftemplate_name: $ => $.name,
    _defmodule_name: $ => $.name,
    _superclass_name: $ => $.name,
    _definstances_name: $ => $.name,
    _module_name: $ => $.name,
    _construct_name: $ => $.name,
    name: $ => prec(1, choice($.symbol, $.qualified_name)),
    qualified_name: $ => seq($.symbol, '::', $.symbol),
    string: $ => /\"([^\"\\]|\\(.|\n))*\"/,
    invalid_variable_name: $ => token.immediate(/[^a-zA-Z*\u0080-\uFFFF\s()";][^\s"()&|~;<]*/),

    float: $ => prec(2,/[+-]?(\d+\.\d*([eE][+-]?\d+)?|\.\d+([eE][+-]?\d+)?|\d+[eE][+-]?\d+)/),
    integer: $ => prec(1,/[+-]?\d+/),
    _index: $ => $.integer,
    instance_name: $ => /\[[^\s"()&|~;<]+\]/,
    number: $ => prec(1,choice($.float, $.integer)),
    lexeme: $ => choice($.symbol, $.string),
    constant: $ => prec(2,choice($.number, $.string, $.symbol, $.qualified_name, $.instance_name)),
    comment: $ => prec(1,/\"([^\"\\]|\\.)*\"/),
    comment_line: $ => token(seq(';', /[^\n\r]*/)),

    _variable_symbol: $ => alias(token.immediate(/[a-zA-Z*\u0080-\uFFFF][^\s"()&|~;<:]*/), $.symbol),

    _misnamed_variable: $ => seq($.invalid_variable_name, $._variable_symbol),
    symbol: $ => seq($._symbol_word, optional($._symbol_colon)),
    _symbol_word: $ => prec(3,/([^\s"()&|~;<?$:]|<|\$[^\s"()&|~;<?:])[^\s"()&|~;<:]*(:[^\s"()&|~;<:]+)*|\$/),
    _symbol_colon: $ => token.immediate(/:/),


    function_name: $ =>  prec(2,choice($.symbol, $.qualified_name, "=", "<=", "<", ">", ">=", "<>")),
    _slot_name: $ => prec(1, $.name),
    _rule_name: $ => $.name,
    _fact_name: $ => $.name,

	single_field_variable: $ => prec.left(5,seq('?', choice($._variable_symbol, $._misnamed_variable))),
	multifield_variable: $ => prec(5, seq('$?', choice($._variable_symbol, $._misnamed_variable))),
	special_variable: $ => prec(1,seq('?', $._variable_symbol, alias(/:/, ':'), $._slot_name)),

    multifield_global_variable: $ => /\$\?\*[^\s"()\&|<~]*\*/,
    variable: $ => choice($.special_variable, $.single_field_variable, $.multifield_variable, $.global_variable, $.multifield_global_variable),
	cond_body: $ => repeat1($._expression),
    then: $ => "then",
    else: $ => "else",
    if_statement: $ => seq('(', "if", $._expression, $.then, optional($.cond_body), optional(seq($.else, optional($.cond_body))), ')'),

    function_call: $ => choice($.fact_query, $.instance_query, $.if_statement, $.progn_dollar_expression, $.loop_for_count_expression, $.with_open_file_expression, $.fact_action, $.instance_action, $._plain_call),
    _plain_call: $ => seq('(', $.function_name, repeat($._expression), ')'),

    fact_action: $ => seq(
      '(',
      choice(
        seq(alias('assert', $.fact_action_name), repeat1($.RHS_pattern)),
        seq(alias(choice('modify', 'duplicate'), $.fact_action_name), $._fact_specifier, repeat($.RHS_slot))
      ),
      ')'
    ),
    _fact_specifier: $ => choice($.variable, $.integer, $.function_call),

    instance_action: $ => seq(
      '(', $.instance_action_name,
      choice(
        $.instance_definition,
        seq($._expression, optional(seq('to', $._expression)), repeat($.slot_override))
      ),
      ')'
    ),
    instance_action_name: $ => choice(
      'make-instance', 'active-make-instance',
      'modify-instance', 'active-modify-instance', 'message-modify-instance', 'active-message-modify-instance',
      'duplicate-instance', 'active-duplicate-instance', 'message-duplicate-instance', 'active-message-duplicate-instance',
      'initialize-instance', 'active-initialize-instance'
    ),

    progn_dollar_expression: $ => seq(
      '(', 'progn$',
      choice($._expression, $.progn_dollar_binding),
      repeat($.action),
      ')'
    ),
    progn_dollar_binding: $ => seq('(', $.single_field_variable, $._expression, ')'),

    loop_for_count_expression: $ => seq(
      '(', 'loop-for-count',
      choice($._expression, $.loop_for_count_binding),
      choice(seq('do', repeat($.action)), repeat1($.action)),
      ')'
    ),
    loop_for_count_binding: $ => seq('(', $.single_field_variable, $._expression, optional($._expression), ')'),

    with_open_file_expression: $ => seq(
      '(', 'with-open-file',
      $.file_specification,
      repeat($.action),
      ')'
    ),
    file_specification: $ => seq('(', $._expression, $._expression, optional($._expression), ')'),
    fact_query: $ => prec(1, choice($.any_factp_expression, $.find_fact_expression, $.find_all_facts_expression, $.do_for_fact_expression, $.do_for_all_facts_expression, $.delayed_do_for_all_facts_expression)),
    instance_query: $ => prec(1, choice($.any_instancep_expression, $.find_instance_expression, $.find_all_instances_expression, $.do_for_instance_expression, $.do_for_all_instances_expression, $.delayed_do_for_all_instances_expression)),

    any_instancep_expression: $ => seq('(', 'any-instancep', $.instance_set_template, $.query, ')'),
    find_instance_expression: $ => seq('(', 'find-instance', $.instance_set_template, $.query, ')'),
    find_all_instances_expression: $ => seq('(', 'find-all-instances', $.instance_set_template, $.query, ')'),
    do_for_instance_expression: $ => seq('(', 'do-for-instance', $.instance_set_template, $.query, repeat($.action), ')'),
    do_for_all_instances_expression: $ => seq('(', 'do-for-all-instances', $.instance_set_template, $.query, repeat($.action), ')'),
    delayed_do_for_all_instances_expression: $ => seq('(', 'delayed-do-for-all-instances', $.instance_set_template, $.query, repeat($.action), ')'),

    instance_set_template: $ => seq('(', repeat1($.instance_set_member_template), ')'),
    instance_set_member_template: $ => seq('(', $.single_field_variable, repeat1(choice($._class_name, $.variable, $.function_call)), ')'),
    any_factp_expression: $ => seq(
  '(',
  'any-factp',
  $.fact_set_template,
  $.query,
  ')'
    ),
	find_fact_expression: $ => seq(
  '(',
  'find-fact',
  $.fact_set_template,
  $.query,
  ')'
),

find_all_facts_expression: $ => seq(
  '(',
  'find-all-facts',
  $.fact_set_template,
  $.query,
  ')'
),

do_for_fact_expression: $ => seq(
  '(',
  'do-for-fact',
  $.fact_set_template,
  $.query,
  repeat($.action),
  ')'
),

do_for_all_facts_expression: $ => seq(
  '(',
  'do-for-all-facts',
  $.fact_set_template,
  $.query,
  repeat($.action),
  ')'
),

delayed_do_for_all_facts_expression: $ => seq(
  '(',
  'delayed-do-for-all-facts',
  $.fact_set_template,
  $.query,
  repeat($.action),
  ')'
),

    query: $ => choice($._expression ),
    fact_set_template: $ => seq('(', repeat1($.fact_set_member_template), ')'),

    fact_set_member_template: $ => seq('(', $._fact_set_member_variable, $._deftemplate_restrictions, ')'),

    _fact_set_member_variable: $ => $.single_field_variable,

    _deftemplate_restrictions: $ => repeat1($._deftemplate_name_expression),
    _deftemplate_name_expression: $ => choice($._deftemplate_name, $.variable, $.function_call),

    _expression: $ => choice($.constant, $.variable, $.function_call),
    _integer_expression: $ => $._expression,
    _instance_name_expression: $ => $._expression,
    _class_name_expression: $ => $._expression,
    _slot_name_expression: $ => $._expression,
    action: $ => $._expression,

    construct: $ => choice($.deffacts_construct, $.defglobal_construct, $.defrule_construct, $.deftemplate_construct ,$.deffunction_construct, $.defgeneric_construct, $.defmethod_construct, $.defclass_construct, $.definstances_construct, $.defmessage_handler_construct, $.defmodule_construct),
    defglobal_construct: $ => seq(
      '(', 'defglobal',
      optional($.name),
      repeat($.global_assignment),
      ')'
    ),

    _deffacts_name: $ => $.name,
    defrule_construct: $ => seq('(', 'defrule', $._rule_name, $.defrule_body, ')'),
	defrule_body: $ => seq(
	  optional($.comment),
	  optional($.declaration),
	  repeat(alias($._logical_conditional_element, $.conditional_element)),
	  repeat(alias($._later_conditional_element, $.conditional_element)),
	  '=>',
	  repeat($.action)
	),
	_logical_conditional_element: $ => $.logical_CE,
	_later_conditional_element: $ => choice(
	  $.pattern_CE, $.assigned_pattern_CE, $.not_CE, $.and_CE, $.or_CE,
	  $.test_CE, $.exists_CE, $.forall_CE, $.misplaced_logical_CE
	),
	misplaced_logical_CE: $ => prec(-1, seq('(', 'logical', repeat1($.conditional_element), ')')),
    deffacts_construct: $ => seq('(','deffacts', $._deffacts_name, optional($.comment), repeat($.deffacts_body), ')'),
	deffacts_body: $ => $.RHS_pattern,

    deftemplate_construct: $ => seq('(','deftemplate', $._deftemplate_name, optional($.comment), repeat($.slot_definition), ')'),
    slot_definition: $ => choice($.single_slot_definition, $.multislot_definition),
    single_slot_definition: $ => seq('(', choice('slot', 'field'), $._slot_name, repeat($.template_attribute), ')'),
    multislot_definition: $ => seq('(', choice('multislot', 'multifield'), $._slot_name, repeat($.template_attribute), ')'),
    template_attribute: $ => choice($.default_attribute, $.constraint_attribute),


    default_attribute: $ => choice(
      seq('(','default', optional(choice('?DERIVE', '?NONE', repeat1($._expression))), ')'),
      seq('(','default-dynamic', repeat($._expression), ')')
    ),

    template_RHS_pattern: $ => prec(1, seq('(', $._fact_name, repeat1($.RHS_slot), ')')),
    ordered_RHS_pattern: $ => prec(2,seq('(', $._fact_name, repeat($.RHS_field), ')')),

    _plain_RHS_pattern: $ => prec.dynamic(-1, seq('(', $._plain_fact_name, repeat(alias($._plain_RHS_field, $.RHS_field)), ')')),
    _plain_fact_name: $ => $.name,
    _plain_RHS_field: $ => choice($.variable, $.constant, alias($._plain_call, $.function_call), seq('=', $.function_call)),


    RHS_slot: $ => prec(1,choice($.single_field_RHS_slot, $.multifield_RHS_slot)),
    RHS_field: $ => prec(2,choice($.variable, $.constant, $.function_call, seq('=', $.function_call))),
    RHS_pattern: $ => choice($.template_RHS_pattern, $.ordered_RHS_pattern, alias($._plain_RHS_pattern, $.ordered_RHS_pattern)),

    single_field_RHS_slot: $ => prec(1,seq('(', $._slot_name, $.RHS_field, ')')),

    multifield_RHS_slot: $ => seq('(', $._slot_name, repeat($.RHS_field), ')'),

    declaration: $ => seq('(','declare', repeat1($.rule_property), ')'),

    rule_property: $ => choice(
      seq('(','salience', $._integer_expression, ')'),
      seq('(','auto-focus', $.boolean_symbol, ')')
    ),

    boolean_symbol: $ => choice('TRUE', 'FALSE'),

    conditional_element: $ => choice(
      $.pattern_CE,
      $.assigned_pattern_CE,
      $.not_CE,
      $.and_CE,
      $.or_CE,
      $.logical_CE,
      $.test_CE,
      $.exists_CE,
      $.forall_CE
    ),

    pattern_CE: $ => choice($.ordered_pattern_CE, $.template_pattern_CE, $.object_pattern_CE),

    assigned_pattern_CE: $ => prec(1, seq($.single_field_variable, '<-', $.pattern_CE)),

    not_CE: $ => seq('(','not', $.conditional_element, ')'),

    and_CE: $ => seq('(','and', repeat1($.conditional_element), ')'),

    or_CE: $ => seq('(','or', repeat1($.conditional_element), ')'),

    logical_CE: $ => seq('(','logical', repeat1($.conditional_element), ')'),

    test_CE: $ => seq('(','test', $.function_call, ')'),

    exists_CE: $ => seq('(','exists', repeat1($.conditional_element), ')'),

    forall_CE: $ => seq('(','forall', repeat1($.conditional_element), ')'),

    ordered_pattern_CE: $ => seq('(', $._fact_name, repeat($.constraint), ')'),

    template_pattern_CE: $ => seq('(', $._deftemplate_name, repeat1($.LHS_slot), ')'),

    object_pattern_CE: $ => seq('(','object', repeat($.attribute_constraint), ')'),

	    attribute_constraint: $ => choice(
      seq('(','is-a', $.constraint, ')'),
      seq('(','name', $.constraint, ')'),
      seq('(', $._slot_name, repeat($.constraint), ')')
    ),


    constraint: $ => prec(4,choice('?', '$?', $.connected_constraint)),

    connected_constraint: $ => choice(
      $.single_constraint,
      seq($.single_constraint, '&', $.connected_constraint),
      seq($.single_constraint, '|', $.connected_constraint)
    ),

    single_constraint: $ => choice($.term, seq('~', $.term)),

    term: $ => choice(
      $.constant,
      $.single_field_variable,
      $.multifield_variable,
      seq(alias(/:/, ':'), $.function_call),
      seq('=', $.function_call)
    ),
    LHS_slot: $ => choice($.single_field_LHS_slot, $.multifield_LHS_slot),

    single_field_LHS_slot: $ => prec(2,seq('(', $._slot_name, $.constraint, ')')),

    multifield_LHS_slot: $ => prec(1,seq('(', $._slot_name, repeat($.constraint), ')')),



    deffunction_construct: $ => seq(
      '(','deffunction',
      $.name,
      optional($.comment),
      seq('(', repeat($.regular_parameter), optional($.wildcard_parameter), ')'),
      repeat($.action),
      ')'
    ),

    regular_parameter: $ => $.single_field_variable,

    wildcard_parameter: $ => $.multifield_variable,

    defgeneric_construct: $ => seq(
      '(','defgeneric',
      $.name,
      optional($.comment),
      ')'
    ),

    defmethod_construct: $ => seq(
      '(','defmethod',
      $.name,
      optional($._index),
      optional($.comment),
      seq('(', repeat($.parameter_restriction), optional($.wildcard_parameter_restriction), ')'),
      repeat($.action),
      ')'
    ),

    parameter_restriction: $ => choice(
      $.single_field_variable,
      seq('(', $.single_field_variable, $._restriction, ')')
    ),

    wildcard_parameter_restriction: $ => choice(
      $.multifield_variable,
      seq('(', $.multifield_variable, $._restriction, ')')
    ),

    _restriction: $ => choice(seq(repeat1($._type), optional($.other_query)), $.other_query),

    _type: $ => $._class_name,

    other_query: $ => choice($.global_variable, $.function_call),

    defclass_construct: $ => seq(
      '(','defclass',
      $.name,
      optional($.comment),
      seq('(','is-a', repeat1($._superclass_name), ')'),
      optional($._class_items),
      optional(choice(
        seq($.role, optional($._class_items), optional(seq($.pattern_match_role, optional($._class_items)))),
        seq($.pattern_match_role, optional($._class_items), optional(seq($.role, optional($._class_items))))
      )),
      ')'
    ),
    _class_items: $ => repeat1(choice($.slot, $.handler_documentation)),

    role: $ => seq('(','role', choice('concrete', 'abstract'), ')'),

    pattern_match_role: $ => seq('(','pattern-match', choice('reactive', 'non-reactive'), ')'),

    slot: $ => choice(
      seq('(','slot', $.name, repeat($.facet), ')'),
      seq('(','multislot', $.name, repeat($.facet), ')')
    ),

    facet: $ => choice(
      $.default_facet,
      $.storage_facet,
      $.access_facet,
      $.propagation_facet,
      $.source_facet,
      $.pattern_match_facet,
      $.visibility_facet,
      $.create_accessor_facet,
      $.override_message_facet,
      $.constraint_attribute
    ),

    default_facet: $ => choice(
      seq('(','default', choice('?DERIVE', '?NONE', repeat($._expression)), ')'),
      seq('(','default-dynamic', repeat($._expression), ')')
    ),

    storage_facet: $ => seq('(','storage', choice('local', 'shared'), ')'),

    access_facet: $ => seq('(','access', choice('read-write', 'read-only', 'initialize-only'), ')'),

    propagation_facet: $ => seq('(','propagation', choice('inherit', 'no-inherit'), ')'),

    source_facet: $ => seq('(','source', choice('exclusive', 'composite'), ')'),

    pattern_match_facet: $ => seq('(','pattern-match', choice('reactive', 'non-reactive'), ')'),

    visibility_facet: $ => seq('(','visibility', choice('private', 'public'), ')'),

    create_accessor_facet: $ => seq('(','create-accessor', choice('?NONE', 'read', 'write', 'read-write'), ')'),

    override_message_facet: $ => seq('(','override-message', choice('?DEFAULT', $._message_name), ')'),

    handler_documentation: $ => seq('(','message-handler', $.name, optional($.handler_type), ')'),

    handler_type: $ => choice('primary', 'around', 'before', 'after'),

    defmessage_handler_construct: $ => seq(
      '(','defmessage-handler',
      $._class_name,
      $._message_name,
      optional($.handler_type),
      optional($.comment),
      seq('(', repeat($.parameter), optional($.wildcard_parameter), ')'),
      repeat($.action),
      ')'
    ),
	parameter: $ => $.single_field_variable,

    wildcard_parameter: $ => $.multifield_variable,

    definstances_construct: $ => seq(
      '(','definstances',
      $._definstances_name,
      optional('active'),
      optional($.comment),
      repeat($.instance_template),
      ')'
    ),

    instance_template: $ => seq('(', $.instance_definition, ')'),

    instance_definition: $ => seq(
      optional($._instance_name_expression),
      'of',
      $._class_name_expression,
      repeat($.slot_override)
    ),

    slot_override: $ => seq(
      '(',
      $._slot_name_expression,
      repeat($._expression),
      ')'
    ),

    defmodule_construct: $ => seq(
      '(','defmodule',
      $._module_name,
      optional($.comment),
      repeat($.port_specification),
      ')'
    ),

    port_specification: $ => choice(
      seq('(','export', $.port_item, ')'),
      seq('(','import', $._module_name, $.port_item, ')')
    ),

    port_item: $ => choice(
      '?ALL',
      '?NONE',
      seq($.port_construct, '?ALL'),
      seq($.port_construct, '?NONE'),
      seq($.port_construct, repeat1($._construct_name))
    ),

    port_construct: $ => choice('deftemplate', 'defclass', 'defglobal', 'deffunction', 'defgeneric'),

    constraint_attribute: $ => choice(
      $.type_attribute,
      $.allowed_constant_attribute,
      $.range_attribute,
      $.cardinality_attribute
    ),

    type_attribute: $ => seq('(','type', $.type_specification, ')'),

    type_specification: $ => choice(
      repeat1($.allowed_type),
      '?VARIABLE'
    ),

    allowed_type: $ => choice(
      'SYMBOL',
      'STRING',
      'LEXEME',
      'INTEGER',
      'FLOAT',
      'NUMBER',
      'INSTANCE-NAME',
      'INSTANCE-ADDRESS',
      'INSTANCE',
      'EXTERNAL-ADDRESS',
      'FACT-ADDRESS'
    ),

    allowed_constant_attribute: $ => choice(
      seq('(','allowed-symbols', $.symbol_list, ')'),
      seq('(','allowed-strings', $.string_list, ')'),
      seq('(','allowed-lexemes', $.lexeme_list, ')'),
      seq('(','allowed-integers', $.integer_list, ')'),
      seq('(','allowed-floats', $.float_list, ')'),
      seq('(','allowed-numbers', $.number_list, ')'),
      seq('(','allowed-instance-names', $.instance_name_list, ')'),
      seq('(','allowed-classes', $.class_name_list, ')'),
      seq('(','allowed-values', $.value_list, ')')
    ),

    symbol_list: $ => choice('?VARIABLE', repeat1($.symbol)),

    string_list: $ => choice('?VARIABLE', repeat1($.string)),

    lexeme_list: $ => choice('?VARIABLE', repeat1($.lexeme)),

    integer_list: $ => choice('?VARIABLE', repeat1($.integer)),

    float_list: $ => choice('?VARIABLE', repeat1($.float)),

    number_list: $ => choice('?VARIABLE', repeat1($.number)),

    instance_name_list: $ => choice('?VARIABLE', repeat1($.instance_name)),

    class_name_list: $ => choice('?VARIABLE', repeat1($._class_name)),

    value_list: $ => choice('?VARIABLE', repeat1($.constant)),

    range_attribute: $ => seq('(','range', $.range_specification, $.range_specification, ')'),

    range_specification: $ => choice($.number, '?VARIABLE'),

    cardinality_attribute: $ => seq('(','cardinality', $.cardinality_specification, $.cardinality_specification, ')'),

    cardinality_specification: $ => choice($.integer, '?VARIABLE'),
  }
});
function inQueryContext($) {
  return $.has('query');
}
