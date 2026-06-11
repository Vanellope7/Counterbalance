import importlib.util
import sys


def dynamic_import_function(file_path, function_name):
    module_name = file_path.split('/')[-1].replace('.', '_')

    # 加载模块
    spec = importlib.util.spec_from_file_location(module_name, file_path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)

    # 返回指定的函数
    return getattr(module, function_name)






if __name__ == "__main__":
    generate_raw_data = dynamic_import_function('1. data_generator.py', 'generate_raw_data')
    generate_prep_data = dynamic_import_function('2.1. DELPHI_data_preparation.py', 'generate_prep_data')
    decision_tree_train = dynamic_import_function('2.2. DELPHI.py', 'decision_tree_train')
    output_evaluation = dynamic_import_function('3. output_evaluation.py', 'output_evaluation')


    version = 'v2'
    version_des = '..............'



    # # Step 1: 生成训练数据 和 测试数据
    # generate_raw_data(version)
    # print('完成 Step 1: 生成训练数据 和 测试数据')
    #
    # # Step 2.1: 生成决策树预处理数据
    # flag21 = generate_prep_data(version)
    # print(f'{flag21} Step 2.1: 生成决策树预处理数据')
    #
    # # Step 2.2: 决策树训练 ---- 依赖于一个需要特定环境的 py 库
    # decision_tree_train(version)

    # # Step 3: 结果评估
    output_evaluation(version)

